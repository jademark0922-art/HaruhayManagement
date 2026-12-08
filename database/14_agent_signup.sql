BEGIN;

ALTER TABLE app.agents ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE app.agents ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved'
    CHECK (status IN ('pending', 'approved', 'rejected'));
ALTER TABLE app.agents ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- One account per contact number (digits only, so "0917-123" and "0917123" match)
CREATE UNIQUE INDEX IF NOT EXISTS uq_agents_contact
    ON app.agents ((regexp_replace(contact_no, '\D', '', 'g')))
    WHERE contact_no IS NOT NULL AND is_archived = FALSE;

-- Never write password hashes into the audit log
CREATE OR REPLACE FUNCTION audit.fn_log_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_role TEXT;
BEGIN
    v_role := current_setting('app.current_role', true);
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit.change_log (table_name, action, actor_role, new_data)
        VALUES (TG_TABLE_NAME, TG_OP, v_role, to_jsonb(NEW) - 'password_hash');
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit.change_log (table_name, action, actor_role, old_data, new_data)
        VALUES (TG_TABLE_NAME, TG_OP, v_role, to_jsonb(OLD) - 'password_hash', to_jsonb(NEW) - 'password_hash');
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit.change_log (table_name, action, actor_role, old_data)
        VALUES (TG_TABLE_NAME, TG_OP, v_role, to_jsonb(OLD) - 'password_hash');
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

-- Clients can only be assigned to approved agents
CREATE OR REPLACE FUNCTION app.fn_check_client_agent() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF NEW.assigned_agent_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.assigned_agent_id IS DISTINCT FROM NEW.assigned_agent_id)
       AND NOT EXISTS (SELECT 1 FROM app.agents
                        WHERE id = NEW.assigned_agent_id AND is_archived = FALSE AND status = 'approved') THEN
        RAISE EXCEPTION 'Agent not found, archived or not approved.';
    END IF;
    RETURN NEW;
END;
$$;

-- Public sign up (no role needed). Always creates a PENDING agent.
CREATE OR REPLACE PROCEDURE app.sp_agent_signup(
    p_name TEXT, p_address TEXT, p_contact TEXT, p_password_hash TEXT
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF btrim(COALESCE(p_name, '')) = '' OR btrim(COALESCE(p_contact, '')) = '' OR p_password_hash IS NULL THEN
        RAISE EXCEPTION 'Name, contact number and password are required.';
    END IF;
    BEGIN
        INSERT INTO app.agents (name, address, contact_no, password_hash, status)
        VALUES (btrim(p_name), NULLIF(btrim(p_address), ''), btrim(p_contact), p_password_hash, 'pending');
    EXCEPTION WHEN unique_violation THEN
        RAISE EXCEPTION 'An agent with this name or contact number already exists.';
    END;
END;
$$;

-- Used by the backend at login (returns the hash, so it is never exposed through the API)
CREATE OR REPLACE FUNCTION app.fn_agent_for_login(p_contact TEXT)
RETURNS TABLE (id BIGINT, name TEXT, password_hash TEXT, status TEXT, is_archived BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT a.id, a.name, a.password_hash, a.status, a.is_archived
      FROM app.agents a
     WHERE regexp_replace(a.contact_no, '\D', '', 'g') = regexp_replace(p_contact, '\D', '', 'g')
       AND a.is_archived = FALSE
     LIMIT 1;
$$;

-- Checked on every agent request, so rejecting/archiving an agent takes effect immediately
CREATE OR REPLACE FUNCTION app.fn_agent_is_active(p_agent_id BIGINT) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (SELECT 1 FROM app.agents
                    WHERE id = p_agent_id AND status = 'approved'
                      AND is_archived = FALSE AND password_hash IS NOT NULL);
$$;

-- Admin only
CREATE OR REPLACE PROCEDURE app.sp_approve_agent(p_agent_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN RAISE EXCEPTION 'Access Denied'; END IF;
    UPDATE app.agents SET status = 'approved', approved_at = now()
     WHERE id = p_agent_id AND status = 'pending' AND is_archived = FALSE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Agent not found or not pending.'; END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE app.sp_reject_agent(p_agent_id BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN RAISE EXCEPTION 'Access Denied'; END IF;
    UPDATE app.agents SET status = 'rejected'
     WHERE id = p_agent_id AND status = 'pending' AND is_archived = FALSE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Agent not found or not pending.'; END IF;
END;
$$;

-- For existing agents that have no password yet (or a forgotten password)
CREATE OR REPLACE PROCEDURE app.sp_set_agent_password(p_agent_id BIGINT, p_password_hash TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) <> 'admin' THEN RAISE EXCEPTION 'Access Denied'; END IF;
    UPDATE app.agents SET password_hash = p_password_hash WHERE id = p_agent_id AND is_archived = FALSE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Agent not found.'; END IF;
END;
$$;

COMMIT;