-- 1. TABLES
CREATE TABLE app.cash_accounts (
    id BIGSERIAL PRIMARY KEY,
    account_name TEXT NOT NULL UNIQUE CHECK (account_name IN ('Cash on Hand', 'Cash in Bank')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO app.cash_accounts (account_name) VALUES ('Cash on Hand'), ('Cash in Bank');

CREATE TABLE app.payments (
    id BIGSERIAL PRIMARY KEY,
    sale_id BIGINT NOT NULL REFERENCES app.sales(id),
    schedule_id BIGINT REFERENCES app.payment_schedules(id),
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    account_id BIGINT NOT NULL REFERENCES app.cash_accounts(id),
    recorded_by TEXT DEFAULT 'Treasurer/Admin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE app.expenses (
    id BIGSERIAL PRIMARY KEY,
    category TEXT NOT NULL CHECK (category IN ('salary', 'commission', 'operational')),
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT,
    account_id BIGINT NOT NULL REFERENCES app.cash_accounts(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE app.ledger_entries (
    id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES app.cash_accounts(id),
    entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
    amount NUMERIC(14,2) NOT NULL,
    source_type TEXT NOT NULL CHECK (source_type IN ('payment', 'expense', 'transfer')),
    source_id BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. TRIGGERS & IMMUTABILITY
CREATE TRIGGER trg_payments_audit AFTER INSERT OR UPDATE OR DELETE ON app.payments FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_payments_no_delete BEFORE DELETE ON app.payments FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();
CREATE TRIGGER trg_expenses_audit AFTER INSERT OR UPDATE OR DELETE ON app.expenses FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_expenses_no_delete BEFORE DELETE ON app.expenses FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();

CREATE OR REPLACE FUNCTION app.fn_ledger_immutable()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Ledger entries are immutable. You cannot edit or delete money history.'; END;
$$;
CREATE TRIGGER trg_ledger_immutable BEFORE UPDATE OR DELETE ON app.ledger_entries FOR EACH ROW EXECUTE FUNCTION app.fn_ledger_immutable();

-- 3. RLS POLICIES
ALTER TABLE app.cash_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.ledger_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY accounts_all ON app.cash_accounts FOR ALL USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));
CREATE POLICY payments_all ON app.payments FOR ALL USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));
CREATE POLICY expenses_all ON app.expenses FOR ALL USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));
CREATE POLICY ledger_read ON app.ledger_entries FOR SELECT USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));

-- 4. PROCEDURES
CREATE OR REPLACE PROCEDURE app.sp_record_payment(
    p_sale_id BIGINT, p_schedule_id BIGINT, p_amount NUMERIC, p_account_id BIGINT
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_payment_id BIGINT;
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    INSERT INTO app.payments (sale_id, schedule_id, amount, account_id) VALUES (p_sale_id, p_schedule_id, p_amount, p_account_id) RETURNING id INTO v_payment_id;
    IF p_schedule_id IS NOT NULL THEN UPDATE app.payment_schedules SET status = 'paid' WHERE id = p_schedule_id AND p_amount >= amount_due; END IF;
    INSERT INTO app.ledger_entries (account_id, amount, source_type, source_id) VALUES (p_account_id, p_amount, 'payment', v_payment_id);
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_record_expense(
    p_category TEXT, p_amount NUMERIC, p_description TEXT, p_account_id BIGINT
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_expense_id BIGINT;
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    INSERT INTO app.expenses (category, amount, description, account_id) VALUES (p_category, p_amount, p_description, p_account_id) RETURNING id INTO v_expense_id;
    INSERT INTO app.ledger_entries (account_id, amount, source_type, source_id) VALUES (p_account_id, -p_amount, 'expense', v_expense_id);
END;
$$;