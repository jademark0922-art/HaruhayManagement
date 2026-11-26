BEGIN;

-- ---------- SALE ----------
CREATE OR REPLACE PROCEDURE app.sp_delete_archived_sale(p_sale_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_archived BOOLEAN;
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN
        RAISE EXCEPTION 'Access Denied: only Admin can permanently delete archived data.';
    END IF;

    SELECT is_archived INTO v_archived FROM app.sales WHERE id = p_sale_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Sale not found.'; END IF;
    IF NOT v_archived THEN RAISE EXCEPTION 'Only archived sales can be deleted. Archive it first.'; END IF;

    PERFORM set_config('app.allow_purge', 'on', true);   -- this transaction only

    DELETE FROM app.payments          WHERE sale_id = p_sale_id AND reversal_of IS NOT NULL;
    DELETE FROM app.payments          WHERE sale_id = p_sale_id;
    DELETE FROM app.payment_schedules WHERE sale_id = p_sale_id;
    DELETE FROM app.documents         WHERE sale_id = p_sale_id;
    DELETE FROM app.sales             WHERE id = p_sale_id;

    PERFORM set_config('app.allow_purge', 'off', true);
    -- The ledger is never deleted: its entries stay as the money history.
END;
$$;

-- ---------- CLIENT ----------
CREATE OR REPLACE PROCEDURE app.sp_delete_archived_client(p_client_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_archived BOOLEAN;
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN
        RAISE EXCEPTION 'Access Denied: only Admin can permanently delete archived data.';
    END IF;

    SELECT is_archived INTO v_archived FROM app.clients WHERE id = p_client_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Client not found.'; END IF;
    IF NOT v_archived THEN RAISE EXCEPTION 'Only archived clients can be deleted. Archive it first.'; END IF;
    IF EXISTS (SELECT 1 FROM app.sales WHERE client_id = p_client_id) THEN
        RAISE EXCEPTION 'Cannot delete: this client still has sales records. Delete those archived sales first.';
    END IF;

    PERFORM set_config('app.allow_purge', 'on', true);
    DELETE FROM app.clients WHERE id = p_client_id;
    PERFORM set_config('app.allow_purge', 'off', true);
END;
$$;

-- ---------- AGENT ----------
CREATE OR REPLACE PROCEDURE app.sp_delete_archived_agent(p_agent_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_archived BOOLEAN;
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN
        RAISE EXCEPTION 'Access Denied: only Admin can permanently delete archived data.';
    END IF;

    SELECT is_archived INTO v_archived FROM app.agents WHERE id = p_agent_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Agent not found.'; END IF;
    IF NOT v_archived THEN RAISE EXCEPTION 'Only archived agents can be deleted. Archive it first.'; END IF;
    IF EXISTS (SELECT 1 FROM app.sales WHERE agent_id = p_agent_id) THEN
        RAISE EXCEPTION 'Cannot delete: this agent still has sales records. Delete those archived sales first.';
    END IF;
    IF EXISTS (SELECT 1 FROM app.clients WHERE assigned_agent_id = p_agent_id) THEN
        RAISE EXCEPTION 'Cannot delete: clients are still assigned to this agent. Assign them to another agent first.';
    END IF;

    PERFORM set_config('app.allow_purge', 'on', true);
    DELETE FROM app.agents WHERE id = p_agent_id;
    PERFORM set_config('app.allow_purge', 'off', true);
END;
$$;

-- ---------- STAFF ----------
CREATE OR REPLACE PROCEDURE app.sp_delete_archived_staff(p_staff_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_archived BOOLEAN;
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN
        RAISE EXCEPTION 'Access Denied: only Admin can permanently delete archived data.';
    END IF;

    SELECT is_archived INTO v_archived FROM app.staff WHERE id = p_staff_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Staff not found.'; END IF;
    IF NOT v_archived THEN RAISE EXCEPTION 'Only archived staff can be deleted. Archive it first.'; END IF;
    IF EXISTS (SELECT 1 FROM app.sales WHERE staff_id = p_staff_id) THEN
        RAISE EXCEPTION 'Cannot delete: this staff member is recorded on sales. Delete those archived sales first.';
    END IF;

    PERFORM set_config('app.allow_purge', 'on', true);
    DELETE FROM app.staff WHERE id = p_staff_id;
    PERFORM set_config('app.allow_purge', 'off', true);
END;
$$;

-- ---------- PROPERTY ----------
CREATE OR REPLACE PROCEDURE app.sp_delete_archived_property(p_property_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_archived BOOLEAN;
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN
        RAISE EXCEPTION 'Access Denied: only Admin can permanently delete archived data.';
    END IF;

    SELECT is_archived INTO v_archived FROM app.properties WHERE id = p_property_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Property not found.'; END IF;
    IF NOT v_archived THEN RAISE EXCEPTION 'Only archived properties can be deleted. Archive it first.'; END IF;
    IF EXISTS (SELECT 1 FROM app.sales WHERE property_id = p_property_id) THEN
        RAISE EXCEPTION 'Cannot delete: this property still has sales records. Delete those archived sales first.';
    END IF;

    PERFORM set_config('app.allow_purge', 'on', true);
    DELETE FROM app.property_photos WHERE property_id = p_property_id;
    DELETE FROM app.properties      WHERE id = p_property_id;
    PERFORM set_config('app.allow_purge', 'off', true);
END;
$$;

COMMIT;