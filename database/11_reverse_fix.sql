BEGIN;

ALTER TABLE app.payments ADD COLUMN IF NOT EXISTS reversal_reason TEXT;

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