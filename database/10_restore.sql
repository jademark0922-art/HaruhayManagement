BEGIN;

CREATE OR REPLACE PROCEDURE app.sp_restore_property(p_property_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v RECORD;
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    SELECT * INTO v FROM app.properties WHERE id = p_property_id AND is_archived = TRUE FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Property not found or not archived.'; END IF;
    IF v.block_no IS NOT NULL AND v.lot_no IS NOT NULL AND EXISTS (
        SELECT 1 FROM app.properties p
         WHERE p.id <> v.id AND p.is_archived = FALSE
           AND lower(btrim(p.location)) = lower(btrim(v.location))
           AND p.block_no = v.block_no AND p.lot_no = v.lot_no) THEN
        RAISE EXCEPTION 'Cannot restore: another active lot already uses this location, block and lot.';
    END IF;
    UPDATE app.properties SET is_archived = FALSE, updated_at = now() WHERE id = p_property_id;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_restore_client(p_client_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    UPDATE app.clients SET is_archived = FALSE WHERE id = p_client_id AND is_archived = TRUE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Client not found or not archived.'; END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_restore_agent(p_agent_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    UPDATE app.agents SET is_archived = FALSE WHERE id = p_agent_id AND is_archived = TRUE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Agent not found or not archived.'; END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_restore_sale(p_sale_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE s RECORD;
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    SELECT * INTO s FROM app.sales WHERE id = p_sale_id AND is_archived = TRUE FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Sale not found or not archived.'; END IF;

    PERFORM 1 FROM app.properties WHERE id = s.property_id FOR UPDATE;
    IF EXISTS (SELECT 1 FROM app.properties WHERE id = s.property_id AND is_archived = TRUE) THEN
        RAISE EXCEPTION 'Restore the lot first: it is archived.';
    END IF;
    IF EXISTS (SELECT 1 FROM app.clients WHERE id = s.client_id AND is_archived = TRUE) THEN
        RAISE EXCEPTION 'Restore the client first: the client is archived.';
    END IF;
    IF EXISTS (SELECT 1 FROM app.agents WHERE id = s.agent_id AND is_archived = TRUE) THEN
        RAISE EXCEPTION 'Restore the agent first: the agent is archived.';
    END IF;
    IF EXISTS (SELECT 1 FROM app.sales WHERE property_id = s.property_id AND is_archived = FALSE AND id <> s.id) THEN
        RAISE EXCEPTION 'Cannot restore: this lot already has another active sale.';
    END IF;

    UPDATE app.sales SET is_archived = FALSE WHERE id = p_sale_id;
    UPDATE app.properties SET status = 'sold', updated_at = now() WHERE id = s.property_id;
END;
$$;

COMMIT;