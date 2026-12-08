
CREATE TABLE IF NOT EXISTS app.reservations (
    id                BIGSERIAL PRIMARY KEY,
    property_id       BIGINT NOT NULL REFERENCES app.properties(id) ON DELETE CASCADE,
    client_id         BIGINT NOT NULL REFERENCES app.clients(id)    ON DELETE CASCADE,
    agent_id          BIGINT REFERENCES app.agents(id) ON DELETE SET NULL,
    status            TEXT NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active','cancelled','expired','converted')),
    reserved_by_role  TEXT NOT NULL,
    reserved_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at        TIMESTAMPTZ,
    notes             TEXT,
    cancelled_at      TIMESTAMPTZ,
    cancelled_by_role TEXT,
    converted_sale_id BIGINT REFERENCES app.sales(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_reservation_one_active
    ON app.reservations (property_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS ix_reservations_client ON app.reservations (client_id);

ALTER TABLE app.reservations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS reservations_staff ON app.reservations;
CREATE POLICY reservations_staff ON app.reservations FOR ALL
    USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));

DROP TRIGGER IF EXISTS trg_reservations_audit ON app.reservations;
CREATE TRIGGER trg_reservations_audit AFTER INSERT OR UPDATE OR DELETE ON app.reservations
    FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();


CREATE OR REPLACE PROCEDURE app.sp_expire_reservations()
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    WITH expired AS (
        UPDATE app.reservations SET status = 'expired'
         WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= now()
        RETURNING property_id
    )
    UPDATE app.properties SET status = 'available', updated_at = now()
     WHERE id IN (SELECT property_id FROM expired) AND status = 'reserved';
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_reserve_property(
    p_property_id BIGINT, p_client_id BIGINT, p_agent_id BIGINT DEFAULT NULL,
    p_expires_at TIMESTAMPTZ DEFAULT NULL, p_notes TEXT DEFAULT NULL
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_role   TEXT := current_setting('app.current_role', true);
    v_prop   RECORD;
    v_client RECORD;
    v_agent  BIGINT;
BEGIN
    IF v_role NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    CALL app.sp_expire_reservations();

    SELECT id, status, is_archived INTO v_prop FROM app.properties WHERE id = p_property_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Property not found.'; END IF;
    IF v_prop.is_archived THEN RAISE EXCEPTION 'Property is archived.'; END IF;
    IF v_prop.status = 'sold' THEN RAISE EXCEPTION 'This lot is already sold.'; END IF;
    IF v_prop.status = 'reserved' THEN RAISE EXCEPTION 'This lot is already reserved.'; END IF;

    SELECT id, assigned_agent_id, is_archived INTO v_client FROM app.clients WHERE id = p_client_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Client not found.'; END IF;
    IF v_client.is_archived THEN RAISE EXCEPTION 'Client is archived.'; END IF;

    v_agent := COALESCE(p_agent_id, v_client.assigned_agent_id);
    IF v_agent IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM app.agents WHERE id = v_agent AND is_archived = FALSE AND status = 'approved'
    ) THEN RAISE EXCEPTION 'Agent not found, archived or not approved.'; END IF;

    IF p_expires_at IS NOT NULL AND p_expires_at <= now() THEN
        RAISE EXCEPTION 'Expiry date must be in the future.';
    END IF;

    INSERT INTO app.reservations (property_id, client_id, agent_id, reserved_by_role, expires_at, notes)
    VALUES (p_property_id, p_client_id, v_agent, v_role, p_expires_at, p_notes);
    UPDATE app.properties SET status = 'reserved', updated_at = now() WHERE id = p_property_id;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_cancel_reservation(p_property_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_role TEXT := current_setting('app.current_role', true);
BEGIN
    IF v_role NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    UPDATE app.reservations
       SET status = 'cancelled', cancelled_at = now(), cancelled_by_role = v_role
     WHERE property_id = p_property_id AND status = 'active';
    IF NOT FOUND THEN RAISE EXCEPTION 'This lot has no active reservation.'; END IF;
    UPDATE app.properties SET status = 'available', updated_at = now()
     WHERE id = p_property_id AND status = 'reserved';
END;
$$;



CREATE OR REPLACE PROCEDURE app.sp_set_property_status(p_property_id BIGINT, p_status TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_old  TEXT;
    v_role TEXT := current_setting('app.current_role', true);
BEGIN
    IF v_role NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    IF p_status = 'reserved' THEN
        RAISE EXCEPTION 'To reserve a lot, choose a client and use the reserve option (POST /api/properties/:id/reserve).';
    END IF;
    IF p_status <> 'available' THEN
        RAISE EXCEPTION 'Status can only be set to available. A lot becomes sold when a sale is recorded.';
    END IF;

    SELECT status INTO v_old FROM app.properties
     WHERE id = p_property_id AND is_archived = FALSE FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Property not found.'; END IF;
    IF v_old = p_status THEN RETURN; END IF;

    IF EXISTS (SELECT 1 FROM app.sales WHERE property_id = p_property_id AND is_archived = FALSE) THEN
        RAISE EXCEPTION 'This lot has an active sale. Archive the sale first.';
    END IF;
    IF v_old = 'sold' AND v_role <> 'admin' THEN
        RAISE EXCEPTION 'Only Admin can reopen a sold lot.';
    END IF;

    UPDATE app.reservations
       SET status = 'cancelled', cancelled_at = now(), cancelled_by_role = v_role
     WHERE property_id = p_property_id AND status = 'active';
    UPDATE app.properties SET status = 'available', updated_at = now() WHERE id = p_property_id;
END;
$$;


-- Block a sale to a different client while the lot is reserved
CREATE OR REPLACE FUNCTION app.fn_sale_check_reservation()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_res RECORD;
BEGIN
    SELECT r.client_id, c.full_name INTO v_res
      FROM app.reservations r JOIN app.clients c ON c.id = r.client_id
     WHERE r.property_id = NEW.property_id AND r.status = 'active'
       AND (r.expires_at IS NULL OR r.expires_at > now());
    IF FOUND AND v_res.client_id <> NEW.client_id THEN
        RAISE EXCEPTION 'This lot is reserved for %. Cancel the reservation first, or record the sale for that client.', v_res.full_name;
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_sales_check_reservation ON app.sales;
CREATE TRIGGER trg_sales_check_reservation BEFORE INSERT ON app.sales
    FOR EACH ROW EXECUTE FUNCTION app.fn_sale_check_reservation();

-- After a sale: mark the reservation converted
CREATE OR REPLACE FUNCTION app.fn_sale_convert_reservation()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    UPDATE app.reservations SET status = 'converted', converted_sale_id = NEW.id
     WHERE property_id = NEW.property_id AND status = 'active' AND client_id = NEW.client_id;
    UPDATE app.reservations SET status = 'expired'
     WHERE property_id = NEW.property_id AND status = 'active';
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_sales_convert_reservation ON app.sales;
CREATE TRIGGER trg_sales_convert_reservation AFTER INSERT ON app.sales
    FOR EACH ROW EXECUTE FUNCTION app.fn_sale_convert_reservation();

-- If an active reservation row is deleted (purge), free the lot
CREATE OR REPLACE FUNCTION app.fn_reservation_deleted()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF OLD.status = 'active' THEN
        UPDATE app.properties SET status = 'available', updated_at = now()
         WHERE id = OLD.property_id AND status = 'reserved';
    END IF;
    RETURN OLD;
END;
$$;
DROP TRIGGER IF EXISTS trg_reservation_deleted ON app.reservations;
CREATE TRIGGER trg_reservation_deleted AFTER DELETE ON app.reservations
    FOR EACH ROW EXECUTE FUNCTION app.fn_reservation_deleted();

-- Block archiving a reserved lot or a client with an active reservation
CREATE OR REPLACE FUNCTION app.fn_block_archive_reserved()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF NEW.is_archived AND NOT OLD.is_archived THEN
        IF TG_TABLE_NAME = 'properties'
           AND EXISTS (SELECT 1 FROM app.reservations WHERE property_id = NEW.id AND status = 'active') THEN
            RAISE EXCEPTION 'This lot has an active reservation. Cancel it first.';
        ELSIF TG_TABLE_NAME = 'clients'
           AND EXISTS (SELECT 1 FROM app.reservations WHERE client_id = NEW.id AND status = 'active') THEN
            RAISE EXCEPTION 'This client has an active reservation. Cancel it first.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_properties_block_archive_reserved ON app.properties;
CREATE TRIGGER trg_properties_block_archive_reserved BEFORE UPDATE OF is_archived ON app.properties
    FOR EACH ROW EXECUTE FUNCTION app.fn_block_archive_reserved();
DROP TRIGGER IF EXISTS trg_clients_block_archive_reserved ON app.clients;
CREATE TRIGGER trg_clients_block_archive_reserved BEFORE UPDATE OF is_archived ON app.clients
    FOR EACH ROW EXECUTE FUNCTION app.fn_block_archive_reserved();

