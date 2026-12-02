BEGIN;

-- ---------- STAFF ----------
CREATE TABLE IF NOT EXISTS app.staff (
    id          BIGSERIAL PRIMARY KEY,
    full_name   TEXT NOT NULL CHECK (btrim(full_name) <> ''),
    contact_no  TEXT,
    position    TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS trg_staff_audit     ON app.staff;
DROP TRIGGER IF EXISTS trg_staff_no_delete ON app.staff;
CREATE TRIGGER trg_staff_audit     AFTER INSERT OR UPDATE OR DELETE ON app.staff FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_staff_no_delete BEFORE DELETE ON app.staff FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();
ALTER TABLE app.staff ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS staff_all ON app.staff;
CREATE POLICY staff_all ON app.staff FOR ALL
    USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));

-- ---------- NEW COLUMNS ----------
ALTER TABLE app.clients ADD COLUMN IF NOT EXISTS assigned_agent_id BIGINT REFERENCES app.agents(id);
ALTER TABLE app.sales   ADD COLUMN IF NOT EXISTS staff_id          BIGINT REFERENCES app.staff(id);
CREATE INDEX IF NOT EXISTS ix_clients_assigned_agent ON app.clients (assigned_agent_id);
CREATE INDEX IF NOT EXISTS ix_sales_staff            ON app.sales (staff_id);

-- A client can only be assigned to an agent that exists and is not archived
CREATE OR REPLACE FUNCTION app.fn_check_client_agent() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF NEW.assigned_agent_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.assigned_agent_id IS DISTINCT FROM NEW.assigned_agent_id)
       AND NOT EXISTS (SELECT 1 FROM app.agents WHERE id = NEW.assigned_agent_id AND is_archived = FALSE) THEN
        RAISE EXCEPTION 'Agent not found or archived.';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_clients_check_agent ON app.clients;
CREATE TRIGGER trg_clients_check_agent BEFORE INSERT OR UPDATE OF assigned_agent_id ON app.clients
    FOR EACH ROW EXECUTE FUNCTION app.fn_check_client_agent();

-- ---------- ARCHIVE / RESTORE STAFF ----------
CREATE OR REPLACE PROCEDURE app.sp_archive_staff(p_staff_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    UPDATE app.staff SET is_archived = TRUE WHERE id = p_staff_id AND is_archived = FALSE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Staff not found or already archived.'; END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_restore_staff(p_staff_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    UPDATE app.staff SET is_archived = FALSE WHERE id = p_staff_id AND is_archived = TRUE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Staff not found or not archived.'; END IF;
END;
$$;

-- ---------- CREATE SALE (now records the staff who handled the visit) ----------
DROP PROCEDURE IF EXISTS app.sp_create_sale(BIGINT, BIGINT, BIGINT, NUMERIC, NUMERIC, TEXT, INT);

CREATE OR REPLACE PROCEDURE app.sp_create_sale(
    p_property_id BIGINT, p_client_id BIGINT, p_agent_id BIGINT, p_sale_price NUMERIC,
    p_commission_amount NUMERIC, p_payment_type TEXT, p_term_months INT DEFAULT 0,
    p_staff_id BIGINT DEFAULT NULL
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_sale_id     BIGINT;
    v_prop        RECORD;
    v_client      RECORD;
    v_agent_id    BIGINT;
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

    -- Staff who handled the visit (required)
    IF p_staff_id IS NULL THEN
        RAISE EXCEPTION 'Choose the staff member who handled the visit.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM app.staff WHERE id = p_staff_id AND is_archived = FALSE) THEN
        RAISE EXCEPTION 'Staff not found or archived.';
    END IF;

    -- Client, and the agent the client is assigned to (used when no agent is chosen)
    SELECT id, assigned_agent_id, is_archived INTO v_client FROM app.clients WHERE id = p_client_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Client not found.'; END IF;
    IF v_client.is_archived THEN RAISE EXCEPTION 'Client is archived.'; END IF;

    v_agent_id := COALESCE(p_agent_id, v_client.assigned_agent_id);
    IF v_agent_id IS NULL THEN
        RAISE EXCEPTION 'No agent: choose an agent, or assign an agent to the client first.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM app.agents WHERE id = v_agent_id AND is_archived = FALSE) THEN
        RAISE EXCEPTION 'Agent not found or archived.';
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

    INSERT INTO app.sales (property_id, client_id, agent_id, staff_id, sale_price, commission_amount, payment_type)
    VALUES (p_property_id, p_client_id, v_agent_id, p_staff_id, p_sale_price, p_commission_amount, p_payment_type)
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

-- ---------- VIEW: sales summary now shows agent and staff (new columns at the end) ----------
CREATE OR REPLACE VIEW app.v_active_sales_summary AS
SELECT s.id AS sale_id, c.full_name AS client_name, p.title_no AS property_title, s.sale_price, s.payment_type, s.sale_date,
       a.name AS agent_name, st.full_name AS staff_name
FROM app.sales s
JOIN app.clients c ON s.client_id = c.id
JOIN app.properties p ON s.property_id = p.id
LEFT JOIN app.agents a ON a.id = s.agent_id
LEFT JOIN app.staff st ON st.id = s.staff_id
WHERE s.is_archived = FALSE;

-- ---------- ADMIN PURGE: also purges archived staff; keeps agents that clients are still assigned to ----------
CREATE OR REPLACE FUNCTION app.fn_purge_archived() RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    n_sales INT; n_props INT; n_clients INT; n_agents INT; n_staff INT;
    k_props INT; k_clients INT; k_agents INT; k_staff INT;
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN
        RAISE EXCEPTION 'Access Denied: only Admin can permanently delete archived data.';
    END IF;

    PERFORM set_config('app.allow_purge', 'on', true);   -- this transaction only

    DELETE FROM app.payments
     WHERE reversal_of IS NOT NULL AND sale_id IN (SELECT id FROM app.sales WHERE is_archived = TRUE);
    DELETE FROM app.payments          WHERE sale_id IN (SELECT id FROM app.sales WHERE is_archived = TRUE);
    DELETE FROM app.payment_schedules WHERE sale_id IN (SELECT id FROM app.sales WHERE is_archived = TRUE);
    DELETE FROM app.documents         WHERE sale_id IN (SELECT id FROM app.sales WHERE is_archived = TRUE);
    DELETE FROM app.sales WHERE is_archived = TRUE;
    GET DIAGNOSTICS n_sales = ROW_COUNT;

    DELETE FROM app.property_photos
     WHERE property_id IN (SELECT p.id FROM app.properties p
                            WHERE p.is_archived = TRUE
                              AND NOT EXISTS (SELECT 1 FROM app.sales s WHERE s.property_id = p.id));
    DELETE FROM app.properties p
     WHERE p.is_archived = TRUE AND NOT EXISTS (SELECT 1 FROM app.sales s WHERE s.property_id = p.id);
    GET DIAGNOSTICS n_props = ROW_COUNT;

    DELETE FROM app.clients c
     WHERE c.is_archived = TRUE AND NOT EXISTS (SELECT 1 FROM app.sales s WHERE s.client_id = c.id);
    GET DIAGNOSTICS n_clients = ROW_COUNT;

    DELETE FROM app.agents a
     WHERE a.is_archived = TRUE AND NOT EXISTS (SELECT 1 FROM app.sales s WHERE s.agent_id = a.id)
       AND NOT EXISTS (SELECT 1 FROM app.clients c WHERE c.assigned_agent_id = a.id);
    GET DIAGNOSTICS n_agents = ROW_COUNT;

    DELETE FROM app.staff st
     WHERE st.is_archived = TRUE AND NOT EXISTS (SELECT 1 FROM app.sales s WHERE s.staff_id = st.id);
    GET DIAGNOSTICS n_staff = ROW_COUNT;

    SELECT count(*) INTO k_props   FROM app.properties WHERE is_archived = TRUE;
    SELECT count(*) INTO k_clients FROM app.clients    WHERE is_archived = TRUE;
    SELECT count(*) INTO k_agents  FROM app.agents     WHERE is_archived = TRUE;
    SELECT count(*) INTO k_staff   FROM app.staff      WHERE is_archived = TRUE;

    PERFORM set_config('app.allow_purge', 'off', true);

    RETURN jsonb_build_object(
        'deleted', jsonb_build_object('sales', n_sales, 'properties', n_props, 'clients', n_clients, 'agents', n_agents, 'staff', n_staff),
        'kept_because_still_in_use', jsonb_build_object('properties', k_props, 'clients', k_clients, 'agents', k_agents, 'staff', k_staff));
END;
$$;

COMMIT;