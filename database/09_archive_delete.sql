-- ====================================================================
-- 09_archive_delete.sql  (run AFTER 07 and 08; safe to run more than once)
-- Archive  : admin AND treasurer  (sales, properties, clients, agents)
-- Delete   : admin ONLY           (permanently removes archived data)
-- Both roles can SEE archived data through the "archived" list endpoints.
-- ====================================================================
BEGIN;

-- ---------- ARCHIVE (admin or treasurer) ----------
CREATE OR REPLACE PROCEDURE app.sp_archive_sale(p_sale_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    UPDATE app.sales SET is_archived = TRUE WHERE id = p_sale_id AND is_archived = FALSE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Sale not found or already archived.'; END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_archive_property(p_property_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    PERFORM 1 FROM app.properties WHERE id = p_property_id AND is_archived = FALSE FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Property not found or already archived.'; END IF;
    IF EXISTS (SELECT 1 FROM app.sales WHERE property_id = p_property_id AND is_archived = FALSE) THEN
        RAISE EXCEPTION 'This lot has an active sale. Archive the sale first.';
    END IF;
    UPDATE app.properties SET is_archived = TRUE, updated_at = now() WHERE id = p_property_id;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_archive_client(p_client_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    PERFORM 1 FROM app.clients WHERE id = p_client_id AND is_archived = FALSE FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Client not found or already archived.'; END IF;
    IF EXISTS (SELECT 1 FROM app.sales WHERE client_id = p_client_id AND is_archived = FALSE) THEN
        RAISE EXCEPTION 'This client has an active sale. Archive the sale first.';
    END IF;
    UPDATE app.clients SET is_archived = TRUE WHERE id = p_client_id;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_archive_agent(p_agent_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    UPDATE app.agents SET is_archived = TRUE WHERE id = p_agent_id AND is_archived = FALSE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Agent not found or already archived.'; END IF;
END;
$$;

-- ---------- DELETE (admin only) ----------
-- Permanently removes ARCHIVED data. Order: sales (with their payments, schedules, documents),
-- then properties (with photos), clients and agents that no remaining sale still uses.
-- Archived rows still used by a sale are kept and counted. ledger_entries are NEVER deleted.
-- Every deleted row is still written to audit.change_log.
CREATE OR REPLACE FUNCTION app.fn_purge_archived() RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    n_sales INT; n_props INT; n_clients INT; n_agents INT;
    k_props INT; k_clients INT; k_agents INT;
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
     WHERE a.is_archived = TRUE AND NOT EXISTS (SELECT 1 FROM app.sales s WHERE s.agent_id = a.id);
    GET DIAGNOSTICS n_agents = ROW_COUNT;

    SELECT count(*) INTO k_props   FROM app.properties WHERE is_archived = TRUE;
    SELECT count(*) INTO k_clients FROM app.clients    WHERE is_archived = TRUE;
    SELECT count(*) INTO k_agents  FROM app.agents     WHERE is_archived = TRUE;

    PERFORM set_config('app.allow_purge', 'off', true);

    RETURN jsonb_build_object(
        'deleted', jsonb_build_object('sales', n_sales, 'properties', n_props, 'clients', n_clients, 'agents', n_agents),
        'kept_because_still_in_use', jsonb_build_object('properties', k_props, 'clients', k_clients, 'agents', k_agents));
END;
$$;

-- ---------- LOT STATUS: message now matches (the treasurer can archive a sale too) ----------
CREATE OR REPLACE PROCEDURE app.sp_set_property_status(p_property_id BIGINT, p_status TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_old  TEXT;
    v_role TEXT := current_setting('app.current_role', true);
BEGIN
    IF v_role NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    IF p_status NOT IN ('available', 'reserved') THEN
        RAISE EXCEPTION 'Status can only be set to available or reserved. A lot becomes sold when a sale is recorded.';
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

    UPDATE app.properties SET status = p_status, updated_at = now() WHERE id = p_property_id;
END;
$$;

COMMIT;