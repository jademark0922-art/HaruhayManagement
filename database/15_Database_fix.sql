CREATE OR REPLACE FUNCTION app.fn_refresh_schedule_status(p_schedule_id BIGINT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_due NUMERIC; v_paid NUMERIC;
BEGIN
    IF p_schedule_id IS NULL THEN RETURN; END IF;
    SELECT amount_due INTO v_due FROM app.payment_schedules WHERE id = p_schedule_id;
    IF NOT FOUND THEN RETURN; END IF;
    SELECT COALESCE(SUM(amount), 0) INTO v_paid FROM app.payments WHERE schedule_id = p_schedule_id;
    UPDATE app.payment_schedules
       SET status = CASE WHEN v_paid >= v_due THEN 'paid' ELSE 'pending' END
     WHERE id = p_schedule_id;
END;
$$;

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

    INSERT INTO app.ledger_entries (account_id, amount, source_type, source_id)
    VALUES (p_account_id, p_amount, 'payment', v_payment_id);

    PERFORM app.fn_refresh_schedule_status(p_schedule_id);
END;
$$;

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

    INSERT INTO app.payments (sale_id, schedule_id, amount, account_id, recorded_by, reversal_of, reversal_reason)
    VALUES (v_payment.sale_id, v_payment.schedule_id, -v_payment.amount, v_payment.account_id,
            current_setting('app.current_role', true), p_payment_id, btrim(p_reason))
    RETURNING id INTO v_reversal_id;

    INSERT INTO app.ledger_entries (account_id, amount, source_type, source_id)
    VALUES (v_payment.account_id, -v_payment.amount, 'payment', v_reversal_id);

    PERFORM app.fn_refresh_schedule_status(v_payment.schedule_id);

    INSERT INTO audit.change_log (table_name, action, actor_role, old_data)
    VALUES ('app.payments', 'REVERSE', current_setting('app.current_role', true),
            jsonb_build_object('original_payment_id', p_payment_id,
                               'reversal_payment_id', v_reversal_id,
                               'reason', p_reason));
END;
$$;

UPDATE app.payment_schedules ps
   SET status = CASE WHEN COALESCE((SELECT SUM(p.amount) FROM app.payments p WHERE p.schedule_id = ps.id), 0) >= ps.amount_due
                     THEN 'paid' ELSE 'pending' END;


CREATE OR REPLACE VIEW app.v_agent_commissions AS
SELECT a.id AS agent_id, a.name AS agent_name, COUNT(s.id) AS total_sales,
       COALESCE(SUM(s.commission_amount), 0) AS total_commission
FROM app.agents a
LEFT JOIN app.sales s ON a.id = s.agent_id AND s.is_archived = FALSE
GROUP BY a.id, a.name;

CREATE OR REPLACE VIEW app.v_monthly_sales_report AS
SELECT TO_CHAR(sale_date, 'YYYY-MM') AS sales_month, COUNT(id) AS properties_sold,
       COALESCE(SUM(sale_price), 0) AS total_revenue
FROM app.sales
WHERE is_archived = FALSE
GROUP BY TO_CHAR(sale_date, 'YYYY-MM')
ORDER BY sales_month DESC;

CREATE OR REPLACE PROCEDURE app.sp_update_document(
    p_document_id BIGINT, p_status TEXT, p_location TEXT DEFAULT NULL, p_notes TEXT DEFAULT NULL
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    UPDATE app.documents
       SET status            = COALESCE(p_status, status),
           physical_location = COALESCE(p_location, physical_location),
           notes             = COALESCE(p_notes, notes),
           updated_at        = now()
     WHERE id = p_document_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Document not found.'; END IF;
END;
$$;

