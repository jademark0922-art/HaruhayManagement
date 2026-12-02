-- ====================================================================
-- 1. USER-DEFINED FUNCTIONS (We need 5)
-- ====================================================================

-- Function A: Calculate the remaining balance of a specific sale
CREATE OR REPLACE FUNCTION app.fn_get_remaining_balance(p_sale_id BIGINT)
RETURNS NUMERIC LANGUAGE sql STABLE AS $$
    SELECT s.sale_price - COALESCE(SUM(p.amount), 0)
    FROM app.sales s
    LEFT JOIN app.payments p ON s.id = p.sale_id
    WHERE s.id = p_sale_id
    GROUP BY s.sale_price;
$$;

-- Function B: Count how many months a client has left to pay
CREATE OR REPLACE FUNCTION app.fn_count_pending_schedules(p_sale_id BIGINT)
RETURNS INT LANGUAGE sql STABLE AS $$
    SELECT COUNT(*)::INT 
    FROM app.payment_schedules 
    WHERE sale_id = p_sale_id AND status = 'pending';
$$;

-- Function C: Get the current cash balance of an account (Bank or Hand)
CREATE OR REPLACE FUNCTION app.fn_get_account_balance(p_account_id BIGINT)
RETURNS NUMERIC LANGUAGE sql STABLE AS $$
    SELECT COALESCE(SUM(amount), 0) 
    FROM app.ledger_entries 
    WHERE account_id = p_account_id;
$$;

-- ====================================================================
-- 2. DATABASE VIEWS (We need 5)
-- ====================================================================

-- View 1: A clean summary of Active Sales
CREATE OR REPLACE VIEW app.v_active_sales_summary AS
SELECT s.id AS sale_id, c.full_name AS client_name, p.title_no AS property_title, s.sale_price, s.payment_type, s.sale_date
FROM app.sales s
JOIN app.clients c ON s.client_id = c.id
JOIN app.properties p ON s.property_id = p.id
WHERE s.is_archived = FALSE;

-- View 2: Cash Flow Ledger
CREATE OR REPLACE VIEW app.v_cash_flow_ledger AS
SELECT l.id AS entry_id, a.account_name, l.entry_date, l.amount, l.source_type
FROM app.ledger_entries l
JOIN app.cash_accounts a ON l.account_id = a.id
ORDER BY l.entry_date DESC;

-- View 3: Document Checklist Status
CREATE OR REPLACE VIEW app.v_document_status AS
SELECT d.id AS doc_id, s.id AS sale_id, c.full_name AS client_name, d.doc_type, d.status, d.physical_location
FROM app.documents d
JOIN app.sales s ON d.sale_id = s.id
JOIN app.clients c ON s.client_id = c.id;

-- View 4: Agent Commission Report
CREATE OR REPLACE VIEW app.v_agent_commissions AS
SELECT a.id AS agent_id, a.name AS agent_name, COUNT(s.id) AS total_sales, COALESCE(SUM(s.commission_amount), 0) AS total_commission
FROM app.agents a
LEFT JOIN app.sales s ON a.id = s.agent_id
GROUP BY a.id, a.name;

-- View 5: Monthly Sales Report
CREATE OR REPLACE VIEW app.v_monthly_sales_report AS
SELECT TO_CHAR(sale_date, 'YYYY-MM') AS sales_month, COUNT(id) AS properties_sold, COALESCE(SUM(sale_price), 0) AS total_revenue
FROM app.sales
GROUP BY TO_CHAR(sale_date, 'YYYY-MM')
ORDER BY sales_month DESC;