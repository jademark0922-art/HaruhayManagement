-- 1. Allow negative amounts in payments (for reversals)
ALTER TABLE app.payments DROP CONSTRAINT payments_amount_check;
ALTER TABLE app.payments ADD CONSTRAINT payments_amount_check CHECK (amount <> 0);

-- 2. Create the Reversal Procedure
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

    -- 1. Insert the Reversal Payment (Negative amount)
    INSERT INTO app.payments (sale_id, schedule_id, amount, account_id)
    VALUES (v_payment.sale_id, v_payment.schedule_id, -v_payment.amount, v_payment.account_id)
    RETURNING id INTO v_reversal_id;

    -- 2. Insert into the Ledger (Negative amount to subtract from cash)
    INSERT INTO app.ledger_entries (account_id, amount, source_type, source_id)
    VALUES (v_payment.account_id, -v_payment.amount, 'payment', v_reversal_id);

    -- 3. If the original payment made a schedule 'paid', we must revert it to 'pending'
    IF v_payment.schedule_id IS NOT NULL THEN
        UPDATE app.payment_schedules 
        SET status = 'pending' 
        WHERE id = v_payment.schedule_id;
    END IF;

    -- 4. Log it in the Audit Log with the reason
    INSERT INTO audit.change_log (table_name, action, actor_role, old_data)
    VALUES ('app.payments', 'REVERSE', current_setting('app.current_role', true), jsonb_build_object('original_payment_id', p_payment_id, 'reason', p_reason));
END;
$$;