-- 1. TABLES
CREATE TABLE app.agents (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    contact_no TEXT,
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE app.clients (
    id BIGSERIAL PRIMARY KEY,
    full_name TEXT NOT NULL,
    contact_no TEXT NOT NULL,
    address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE app.sales (
    id BIGSERIAL PRIMARY KEY,
    property_id BIGINT NOT NULL REFERENCES app.properties(id),
    client_id BIGINT NOT NULL REFERENCES app.clients(id),
    agent_id BIGINT REFERENCES app.agents(id),
    sale_price NUMERIC(14,2) NOT NULL CHECK (sale_price > 0),
    commission_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    payment_type TEXT NOT NULL CHECK (payment_type IN ('cash', 'installment')),
    sale_date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE app.payment_schedules (
    id BIGSERIAL PRIMARY KEY,
    sale_id BIGINT NOT NULL REFERENCES app.sales(id),
    due_date DATE NOT NULL,
    amount_due NUMERIC(14,2) NOT NULL CHECK (amount_due > 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. TRIGGERS
CREATE TRIGGER trg_agents_audit AFTER INSERT OR UPDATE OR DELETE ON app.agents FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_agents_no_delete BEFORE DELETE ON app.agents FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();
CREATE TRIGGER trg_clients_audit AFTER INSERT OR UPDATE OR DELETE ON app.clients FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_clients_no_delete BEFORE DELETE ON app.clients FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();
CREATE TRIGGER trg_sales_audit AFTER INSERT OR UPDATE OR DELETE ON app.sales FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_sales_no_delete BEFORE DELETE ON app.sales FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();
CREATE TRIGGER trg_schedules_audit AFTER INSERT OR UPDATE OR DELETE ON app.payment_schedules FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_schedules_no_delete BEFORE DELETE ON app.payment_schedules FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();

-- 3. RLS POLICIES
ALTER TABLE app.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.payment_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY agents_all ON app.agents FOR ALL USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));
CREATE POLICY clients_all ON app.clients FOR ALL USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));
CREATE POLICY sales_all ON app.sales FOR ALL USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));
CREATE POLICY schedules_all ON app.payment_schedules FOR ALL USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));

-- 4. PROCEDURES
CREATE OR REPLACE PROCEDURE app.sp_create_sale(
    p_property_id BIGINT, p_client_id BIGINT, p_agent_id BIGINT, p_sale_price NUMERIC, p_commission_amount NUMERIC, p_payment_type TEXT, p_term_months INT DEFAULT 0
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_sale_id BIGINT;
    v_monthly_due NUMERIC;
    v_counter INT;
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    INSERT INTO app.sales (property_id, client_id, agent_id, sale_price, commission_amount, payment_type) VALUES (p_property_id, p_client_id, p_agent_id, p_sale_price, p_commission_amount, p_payment_type) RETURNING id INTO v_sale_id;
    UPDATE app.properties SET status = 'sold' WHERE id = p_property_id;
    IF p_payment_type = 'installment' THEN
        IF p_term_months <= 0 THEN RAISE EXCEPTION 'Installment term must be > 0.'; END IF;
        v_monthly_due := p_sale_price / p_term_months;
        FOR v_counter IN 1..p_term_months LOOP
            INSERT INTO app.payment_schedules (sale_id, due_date, amount_due) VALUES (v_sale_id, CURRENT_DATE + (v_counter * INTERVAL '1 month'), v_monthly_due);
        END LOOP;
    END IF;
END;
$$;