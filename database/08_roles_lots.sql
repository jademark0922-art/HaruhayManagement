-- ====================================================================
-- 08_roles_lots.sql  (run AFTER 07_fixes.sql; safe to run more than once)
-- 1. Photos: admin/treasurer may add, everyone logged in may read
-- 2. Block and lot columns on properties (+ no duplicate lot in the same area)
-- 3. sp_create_property now accepts block and lot
-- 4. sp_set_property_status: mark a lot available or reserved
-- ====================================================================
BEGIN;

-- 1. PHOTOS
DROP POLICY IF EXISTS photos_insert ON app.property_photos;
CREATE POLICY photos_insert ON app.property_photos FOR INSERT
    WITH CHECK (current_setting('app.current_role', true) IN ('admin', 'treasurer'));

-- 2. BLOCK / LOT
ALTER TABLE app.properties ADD COLUMN IF NOT EXISTS block_no TEXT;
ALTER TABLE app.properties ADD COLUMN IF NOT EXISTS lot_no   TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_properties_block_lot
    ON app.properties (lower(btrim(location)), lower(btrim(block_no)), lower(btrim(lot_no)))
    WHERE block_no IS NOT NULL AND lot_no IS NOT NULL AND is_archived = FALSE;
CREATE INDEX IF NOT EXISTS idx_properties_status ON app.properties (status) WHERE is_archived = FALSE;

-- 3. CREATE PROPERTY (drops every older version first so calls are never ambiguous)
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN SELECT p.oid::regprocedure AS sig
               FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
              WHERE n.nspname = 'app' AND p.proname = 'sp_create_property'
    LOOP
        EXECUTE 'DROP PROCEDURE ' || r.sig;
    END LOOP;
END $$;

CREATE PROCEDURE app.sp_create_property(
    p_title_no TEXT, p_location TEXT, p_area_sqm NUMERIC, p_asking_price NUMERIC,
    p_description TEXT DEFAULT NULL, p_features JSONB DEFAULT '{}'::jsonb,
    p_block_no TEXT DEFAULT NULL, p_lot_no TEXT DEFAULT NULL
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_block TEXT := NULLIF(btrim(p_block_no), '');
    v_lot   TEXT := NULLIF(btrim(p_lot_no), '');
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN
        RAISE EXCEPTION 'Access Denied';
    END IF;
    IF (v_block IS NULL) <> (v_lot IS NULL) THEN
        RAISE EXCEPTION 'Give both block and lot, or leave both empty.';
    END IF;
    INSERT INTO app.properties (title_no, location, area_sqm, asking_price, description, features, block_no, lot_no)
    VALUES (p_title_no, p_location, p_area_sqm, p_asking_price, p_description, COALESCE(p_features, '{}'::jsonb), v_block, v_lot);
END;
$$;

-- 4. SET LOT STATUS (available <-> reserved). A lot becomes 'sold' ONLY through sp_create_sale.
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
        RAISE EXCEPTION 'This lot has an active sale. Archive the sale first (Admin).';
    END IF;
    IF v_old = 'sold' AND v_role <> 'admin' THEN
        RAISE EXCEPTION 'Only Admin can reopen a sold lot.';
    END IF;

    UPDATE app.properties SET status = p_status, updated_at = now() WHERE id = p_property_id;
END;
$$;

COMMIT;