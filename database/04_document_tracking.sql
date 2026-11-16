-- 1. TABLE
CREATE TABLE app.documents (
    id BIGSERIAL PRIMARY KEY,
    sale_id BIGINT NOT NULL REFERENCES app.sales(id),
    doc_type TEXT NOT NULL CHECK (doc_type IN ('Deed of Sale', 'BIR eCAR', 'Land Title Transfer', 'Tax Declaration')),
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Complete')),
    physical_location TEXT,
    notes TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. TRIGGERS & RLS
CREATE TRIGGER trg_documents_audit AFTER INSERT OR UPDATE OR DELETE ON app.documents FOR EACH ROW EXECUTE FUNCTION audit.fn_log_changes();
CREATE TRIGGER trg_documents_no_delete BEFORE DELETE ON app.documents FOR EACH ROW EXECUTE FUNCTION app.fn_block_delete();
ALTER TABLE app.documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY documents_all ON app.documents FOR ALL USING (current_setting('app.current_role', true) IN ('admin', 'treasurer'));

-- 3. AUTO-CHECKLIST TRIGGER
CREATE OR REPLACE FUNCTION app.fn_create_document_checklist()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    INSERT INTO app.documents (sale_id, doc_type, status) VALUES 
    (NEW.id, 'Deed of Sale', 'Pending'), (NEW.id, 'BIR eCAR', 'Pending'), 
    (NEW.id, 'Land Title Transfer', 'Pending'), (NEW.id, 'Tax Declaration', 'Pending');
    RETURN NEW;
END;
$$;
CREATE TRIGGER trg_auto_create_docs AFTER INSERT ON app.sales FOR EACH ROW EXECUTE FUNCTION app.fn_create_document_checklist();

-- 4. PROCEDURE
CREATE OR REPLACE PROCEDURE app.sp_update_document(
    p_document_id BIGINT, p_status TEXT, p_location TEXT DEFAULT NULL, p_notes TEXT DEFAULT NULL
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF current_setting('app.current_role', true) NOT IN ('admin', 'treasurer') THEN RAISE EXCEPTION 'Access Denied'; END IF;
    UPDATE app.documents SET status = p_status, physical_location = p_location, notes = p_notes, updated_at = now() WHERE id = p_document_id;
END;
$$;