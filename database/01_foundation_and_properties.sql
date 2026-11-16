-- WARNING: This drops existing tables to ensure a clean slate.
DROP SCHEMA IF EXISTS app CASCADE;
DROP SCHEMA IF EXISTS audit CASCADE;

CREATE SCHEMA app;
CREATE SCHEMA audit;

-- 1. AUDIT FOUNDATION
CREATE TABLE audit.change_log (
    id BIGSERIAL PRIMARY KEY,
    table_name TEXT NOT NULL,
    action TEXT NOT NULL, 
    actor_role TEXT,      
    old_data JSONB,
    new_data JSONB,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION audit.fn_log_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_role TEXT;
BEGIN
    v_role := current_setting('app.current_role', true);
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit.change_log (table_name, action, actor_role, new_data) VALUES (TG_TABLE_NAME, TG_OP, v_role, to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit.change_log (table_name, action, actor_role, old_data, new_data) VALUES (TG_TABLE_NAME, TG_OP, v_role, to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit.change_log (table_name, action, actor_role, old_data) VALUES (TG_TABLE_NAME, TG_OP, v_role, to_jsonb(OLD));
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION app.fn_block_delete()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Hard delete is disabled on this system. Please use the archive feature.';
END;
$$;

-- 2. PROPERTIES
CREATE TABLE app.properties (
    id BIGSERIAL PRIMARY KEY,
    title_no TEXT NOT NULL UNIQUE, 
    location TEXT NOT NULL,
    area_sqm NUMERIC(12,2) NOT NULL CHECK (area_sqm > 0),
    description TEXT,
    asking_price NUMERIC(14,2) NOT NULL CHECK (asking_price >= 0),
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'sold')),
    features JSONB DEFAULT '{}'::jsonb,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE app.property_photos (
    id BIGSERIAL PRIMARY KEY,
    property_id BIGINT NOT NULL REFERENCES app.properties(id),
    file_url TEXT NOT NULL, 
    caption TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_properties_audit AFTER INSERT OR UPDATE OR DELETE ON app.properties FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_properties_no_delete BEFORE DELETE ON app.properties FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();
CREATE TRIGGER trg_photos_audit AFTER INSERT OR UPDATE OR DELETE ON app.property_photos FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_photos_no_delete BEFORE DELETE ON app.property_photos FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();

ALTER TABLE app.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.property_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY properties_read_all ON app.properties FOR SELECT USING (current_setting('app.current_role', true) IN ('admin', 'treasurer', 'agent'));
CREATE POLICY photos_read_all ON app.property_photos FOR SELECT USING (current_setting('app.current_role', true) IN ('admin', 'treasurer', 'agent'));
CREATE POLICY properties_insert ON app.properties FOR INSERT WITH CHECK (current_setting('app.current_role', true) IN ('admin', 'treasurer'));
CREATE POLICY properties_update ON app.properties FOR UPDATE USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));

CREATE OR REPLACE PROCEDURE app.sp_create_property(
    p_title_no TEXT, p_location TEXT, p_area_sqm NUMERIC, p_asking_price NUMERIC, p_description TEXT DEFAULT NULL, p_features JSONB DEFAULT '{}'::jsonb
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    INSERT INTO app.properties (title_no, location, area_sqm, asking_price, description, features) VALUES (p_title_no, p_location, p_area_sqm, p_asking_price, p_description, p_features);
END;
$$;