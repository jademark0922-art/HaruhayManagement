-- ====================================================================
-- 07_fixes.sql  (run AFTER scripts 01 to 06; safe to run more than once)
-- 1. Missing objects used by the backend (blacklisted_tokens, purge)
-- 2. Missing is_archived columns on agents and clients
-- 3. Indexes on foreign keys
-- 4. Stronger money procedures (no double sale, no overpay, no double reverse)
-- ====================================================================
BEGIN;

-- --------------------------------------------------------------------
-- 1. LOGOUT TOKEN BLACKLIST (used by authController + cleanup job)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS app.blacklisted_tokens (
    token      TEXT PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_blacklisted_tokens_expires ON app.blacklisted_tokens (expires_at);

-- --------------------------------------------------------------------
-- 2. ARCHIVE COLUMNS (agentController / clientController filter on it)
-- --------------------------------------------------------------------
ALTER TABLE app.agents  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE app.clients ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;

-- --------------------------------------------------------------------
-- 3. INDEXES ON FOREIGN KEYS
-- --------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_property_photos_property ON app.property_photos (property_id);
CREATE INDEX IF NOT EXISTS idx_sales_property           ON app.sales (property_id);
CREATE INDEX IF NOT EXISTS idx_sales_client             ON app.sales (client_id);
CREATE INDEX IF NOT EXISTS idx_sales_agent              ON app.sales (agent_id);
CREATE INDEX IF NOT EXISTS idx_schedules_sale           ON app.payment_schedules (sale_id);
CREATE INDEX IF NOT EXISTS idx_payments_sale            ON app.payments (sale_id);
CREATE INDEX IF NOT EXISTS idx_payments_schedule        ON app.payments (schedule_id);
CREATE INDEX IF NOT EXISTS idx_payments_account         ON app.payments (account_id);
CREATE INDEX IF NOT EXISTS idx_expenses_account         ON app.expenses (account_id);
CREATE INDEX IF NOT EXISTS idx_ledger_account           ON app.ledger_entries (account_id);
CREATE INDEX IF NOT EXISTS idx_ledger_source            ON app.ledger_entries (source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_documents_sale           ON app.documents (sale_id);

-- --------------------------------------------------------------------
-- 4a. REVERSAL LINK: one payment can be reversed only once (DB-enforced)
-- --------------------------------------------------------------------
ALTER TABLE app.payments ADD COLUMN IF NOT EXISTS reversal_of BIGINT REFERENCES app.payments(id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_one_reversal
    ON app.payments (reversal_of) WHERE reversal_of IS NOT NULL;

-- --------------------------------------------------------------------
-- 4b. HARD-DELETE BLOCK: still blocked, except inside the admin purge
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION app.fn_block_delete()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF current_setting('app.allow_purge', true) = 'on' THEN
        RETURN OLD;
    END IF;
    RAISE EXCEPTION 'Hard delete is disabled on this system. Please use the archive feature.';
END;
$$;

-- --------------------------------------------------------------------
-- 4c. ADMIN PURGE (called by adminController.purgeArchive)
--     Deletes archived sales + their payments, schedules and documents.
--     ledger_entries are NEVER deleted (money history stays immutable).
--     Every deleted row is still written to audit.change_log.
-- --------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE app.sp_purge_archived_sales()
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_count INT;
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN
        RAISE EXCEPTION 'Access Denied: only Admin can purge archived sales.';
    END IF;

    PERFORM set_config('app.allow_purge', 'on', true);   -- this transaction only

    -- A reversal row points at its original payment, so delete reversals first
    DELETE FROM app.payments
     WHERE reversal_of IS NOT NULL
       AND sale_id IN (SELECT id FROM app.sales WHERE is_archived = TRUE);
    DELETE FROM app.payments
     WHERE sale_id IN (SELECT id FROM app.sales WHERE is_archived = TRUE);
    DELETE FROM app.payment_schedules
     WHERE sale_id IN (SELECT id FROM app.sales WHERE is_archived = TRUE);
    DELETE FROM app.documents
     WHERE sale_id IN (SELECT id FROM app.sales WHERE is_archived = TRUE);
    DELETE FROM app.sales WHERE is_archived = TRUE;
    GET DIAGNOSTICS v_count = ROW_COUNT;

    PERFORM set_config('app.allow_purge', 'off', true);
    RAISE NOTICE 'Purged % archived sale(s).', v_count;
END;
$$;

-- --------------------------------------------------------------------
-- 4d. CREATE SALE: no double sale, valid inputs, installments add up exactly
--     (same signature as before, so the backend needs no change)
-- --------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE app.sp_create_sale(
    p_property_id BIGINT, p_client_id BIGINT, p_agent_id BIGINT, p_sale_price NUMERIC,
    p_commission_amount NUMERIC, p_payment_type TEXT, p_term_months INT DEFAULT 0
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_sale_id     BIGINT;
    v_prop        RECORD;
    v_monthly     NUMERIC;
    v_counter     INT;
    v_amount      NUMERIC;
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;

    IF p_sale_price IS NULL OR p_sale_price <= 0 THEN
        RAISE EXCEPTION 'Sale price must be greater than 0.';
    END IF;
    IF p_commission_amount IS NULL OR p_commission_amount < 0 OR p_commission_amount > p_sale_price THEN
        RAISE EXCEPTION 'Commission must be between 0 and the sale price.';
    END IF;

    -- Lock the property row so two people cannot sell the same lot at once
    SELECT id, status, is_archived INTO v_prop
      FROM app.properties WHERE id = p_property_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Property not found.'; END IF;
    IF v_prop.is_archived THEN RAISE EXCEPTION 'Property is archived and cannot be sold.'; END IF;
    IF v_prop.status = 'sold' THEN RAISE EXCEPTION 'Property is already sold.'; END IF;

    IF p_payment_type = 'installment' AND COALESCE(p_term_months, 0) <= 0 THEN
        RAISE EXCEPTION 'Installment term must be > 0.';
    END IF;

    INSERT INTO app.sales (property_id, client_id, agent_id, sale_price, commission_amount, payment_type)
    VALUES (p_property_id, p_client_id, p_agent_id, p_sale_price, p_commission_amount, p_payment_type)
    RETURNING id INTO v_sale_id;

    UPDATE app.properties SET status = 'sold', updated_at = now() WHERE id = p_property_id;

    IF p_payment_type = 'installment' THEN
        v_monthly := ROUND(p_sale_price / p_term_months, 2);
        FOR v_counter IN 1..p_term_months LOOP
            IF v_counter = p_term_months THEN
                v_amount := p_sale_price - (v_monthly * (p_term_months - 1));  -- last one absorbs rounding
            ELSE
                v_amount := v_monthly;
            END IF;
            INSERT INTO app.payment_schedules (sale_id, due_date, amount_due)
            VALUES (v_sale_id, CURRENT_DATE + (v_counter * INTERVAL '1 month'), v_amount);
        END LOOP;
    END IF;
END;
$$;

-- --------------------------------------------------------------------
-- 4e. RECORD PAYMENT: positive only, no overpayment, schedule must match sale
-- --------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE app.sp_record_payment(
    p_sale_id BIGINT, p_schedule_id BIGINT, p_amount NUMERIC, p_account_id BIGINT
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_payment_id BIGINT;
    v_sale       RECORD;
    v_sched      RECORD;
    v_paid       NUMERIC;
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE EXCEPTION 'Payment amount must be greater than 0.';
    END IF;

    -- Lock the sale so two payments cannot both pass the balance check
    SELECT id, sale_price, is_archived INTO v_sale FROM app.sales WHERE id = p_sale_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Sale not found.'; END IF;
    IF v_sale.is_archived THEN RAISE EXCEPTION 'Sale is archived. Cannot record payments.'; END IF;

    SELECT COALESCE(SUM(amount), 0) INTO v_paid FROM app.payments WHERE sale_id = p_sale_id;
    IF p_amount > v_sale.sale_price - v_paid THEN
        RAISE EXCEPTION 'Overpayment: remaining balance is %.', (v_sale.sale_price - v_paid);
    END IF;

    IF p_schedule_id IS NOT NULL THEN
        SELECT id, sale_id, status INTO v_sched FROM app.payment_schedules WHERE id = p_schedule_id FOR UPDATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'Schedule not found.'; END IF;
        IF v_sched.sale_id <> p_sale_id THEN RAISE EXCEPTION 'Schedule does not belong to this sale.'; END IF;
        IF v_sched.status = 'paid' THEN RAISE EXCEPTION 'This schedule is already paid.'; END IF;
    END IF;

    INSERT INTO app.payments (sale_id, schedule_id, amount, account_id, recorded_by)
    VALUES (p_sale_id, p_schedule_id, p_amount, p_account_id, current_setting('app.current_role', true))
    RETURNING id INTO v_payment_id;

    IF p_schedule_id IS NOT NULL THEN
        UPDATE app.payment_schedules SET status = 'paid'
         WHERE id = p_schedule_id AND p_amount >= amount_due;
    END IF;

    INSERT INTO app.ledger_entries (account_id, amount, source_type, source_id)
    VALUES (p_account_id, p_amount, 'payment', v_payment_id);
END;
$$;

-- --------------------------------------------------------------------
-- 4f. REVERSE PAYMENT: reason required, cannot reverse twice, cannot reverse a reversal
-- --------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE app.sp_reverse_payment(
    p_payment_id BIGINT, p_reason TEXT
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_payment     RECORD;
    v_reversal_id BIGINT;
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied: Only Admin or Treasurer can reverse payments.';
    END IF;
    IF p_reason IS NULL OR btrim(p_reason) = '' THEN
        RAISE EXCEPTION 'A reason is required to reverse a payment.';
    END IF;

    SELECT * INTO v_payment FROM app.payments WHERE id = p_payment_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found.'; END IF;
    IF v_payment.amount <= 0 THEN
        RAISE EXCEPTION 'This entry is already a reversal and cannot be reversed.';
    END IF;
    IF EXISTS (SELECT 1 FROM app.payments WHERE reversal_of = p_payment_id) THEN
        RAISE EXCEPTION 'This payment was already reversed.';
    END IF;

    INSERT INTO app.payments (sale_id, schedule_id, amount, account_id, recorded_by, reversal_of)
    VALUES (v_payment.sale_id, v_payment.schedule_id, -v_payment.amount, v_payment.account_id,
            current_setting('app.current_role', true), p_payment_id)
    RETURNING id INTO v_reversal_id;

    INSERT INTO app.ledger_entries (account_id, amount, source_type, source_id)
    VALUES (v_payment.account_id, -v_payment.amount, 'payment', v_reversal_id);

    IF v_payment.schedule_id IS NOT NULL THEN
        UPDATE app.payment_schedules SET status = 'pending' WHERE id = v_payment.schedule_id;
    END IF;

    INSERT INTO audit.change_log (table_name, action, actor_role, old_data)
    VALUES ('app.payments', 'REVERSE', current_setting('app.current_role', true),
            jsonb_build_object('original_payment_id', p_payment_id,
                               'reversal_payment_id', v_reversal_id,
                               'reason', p_reason));
END;
$$;

COMMIT;

-- 1. Add the column to the payments table
ALTER TABLE app.payments ADD COLUMN reversal_reason TEXT;

-- 2. Update the stored procedure to accept and save the reason
CREATE OR REPLACE PROCEDURE app.sp_reverse_payment(
    p_payment_id BIGINT,
    p_reason TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_payment RECORD;
    v_reversal_id BIGINT;
BEGIN
    -- Only Admin or Treasurer can reverse
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied: Only Admin or Treasurer can reverse payments.';
    END IF;

    -- Find the original payment
    SELECT * INTO v_payment FROM app.payments WHERE id = p_payment_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Payment not found.';
    END IF;

    -- Insert the Reversal Payment (Now with the reason!)
    INSERT INTO app.payments (
        sale_id, schedule_id, amount, account_id, reversal_of, reversal_reason
    )
    VALUES (
        v_payment.sale_id, v_payment.schedule_id, -v_payment.amount, v_payment.account_id, p_payment_id, p_reason
    )
    RETURNING id INTO v_reversal_id;

    -- Insert into the Ledger
    INSERT INTO app.ledger_entries (account_id, amount, source_type, source_id)
    VALUES (v_payment.account_id, -v_payment.amount, 'payment', v_reversal_id);

    -- Revert the schedule status
    IF v_payment.schedule_id IS NOT NULL THEN
        UPDATE app.payment_schedules 
        SET status = 'pending' 
        WHERE id = v_payment.schedule_id;
    END IF;

    -- Log it in the Audit Log (Still good to have here!)
    INSERT INTO audit.change_log (table_name, action, actor_role, old_data)
    VALUES ('app.payments', 'REVERSE', current_setting('app.current_role', true), jsonb_build_object('original_payment_id', p_payment_id, 'reason', p_reason));
END;
$$;