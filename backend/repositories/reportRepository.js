const { executeSecureQuery } = require('../config/db');

exports.getMonthlySales = async (role) => {
    const result = await executeSecureQuery(role, `SELECT * FROM app.v_monthly_sales_report`);
    return result.rows;
};

exports.getAgentCommissions = async (role) => {
    const result = await executeSecureQuery(role, `SELECT * FROM app.v_agent_commissions`);
    return result.rows;
};

exports.getSummary = async (role) => {
    const result = await executeSecureQuery(role, `
        SELECT
          (SELECT COUNT(*) FROM app.documents d
             JOIN app.sales s ON s.id = d.sale_id
            WHERE s.is_archived = FALSE AND d.status <> 'Complete')::int AS pending_docs,
          (SELECT COUNT(*) FROM app.payment_schedules ps
             JOIN app.sales s ON s.id = ps.sale_id
            WHERE s.is_archived = FALSE AND ps.status = 'pending'
              AND ps.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7)::int AS amortizations,
          COALESCE((SELECT SUM(amount) FROM app.expenses
                     WHERE date_trunc('month', expense_date) = date_trunc('month', CURRENT_DATE)), 0) AS expenses
    `);
    return result.rows[0];
};

exports.getSalesReport = async (role, fromDate, toDate) => {
    const conditions = ['s.is_archived = FALSE'];
    const params = [];

    if (fromDate) {
        params.push(fromDate);
        conditions.push(`s.sale_date >= $${params.length}::date`);
    }
    if (toDate) {
        params.push(toDate);
        conditions.push(`s.sale_date <= $${params.length}::date`);
    }

    const sql = `
        SELECT
          s.id AS sale_id,
          s.sale_date,
          s.sale_price,
          s.commission_amount,
          s.payment_type,
          c.full_name AS client_name,
          p.title_no,
          p.location,
          p.block_no,
          p.lot_no,
          a.name AS agent_name,
          st.full_name AS staff_name
        FROM app.sales s
        LEFT JOIN app.clients c ON c.id = s.client_id
        LEFT JOIN app.properties p ON p.id = s.property_id
        LEFT JOIN app.agents a ON a.id = s.agent_id
        LEFT JOIN app.staff st ON st.id = s.staff_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY s.sale_date DESC, s.id DESC
    `;

    const result = await executeSecureQuery(role, sql, params);
    return result.rows;
};

exports.getCollectionsReport = async (role, fromDate, toDate) => {
    const conditions = [];
    const params = [];

    if (fromDate) {
        params.push(fromDate);
        conditions.push(`p.payment_date >= $${params.length}::date`);
    }
    if (toDate) {
        params.push(toDate);
        conditions.push(`p.payment_date <= $${params.length}::date`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
        SELECT
          p.id AS payment_id,
          p.sale_id,
          p.schedule_id,
          p.amount,
          p.payment_date,
          p.recorded_by,
          p.reversal_of,
          p.reversal_reason,
          CASE WHEN p.reversal_of IS NOT NULL OR COALESCE(p.amount, 0) < 0 THEN 'reversed' ELSE 'completed' END AS status,
          ca.account_name,
          c.full_name AS client_name
        FROM app.payments p
        LEFT JOIN app.cash_accounts ca ON ca.id = p.account_id
        LEFT JOIN app.sales s ON s.id = p.sale_id
        LEFT JOIN app.clients c ON c.id = s.client_id
        ${whereClause}
        ORDER BY p.payment_date DESC, p.id DESC
    `;

    const result = await executeSecureQuery(role, sql, params);
    return result.rows;
};

exports.getExpensesReport = async (role, fromDate, toDate) => {
    const conditions = [];
    const params = [];

    if (fromDate) {
        params.push(fromDate);
        conditions.push(`e.expense_date >= $${params.length}::date`);
    }
    if (toDate) {
        params.push(toDate);
        conditions.push(`e.expense_date <= $${params.length}::date`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
        SELECT
          e.id AS expense_id,
          e.expense_date,
          e.category,
          e.description,
          e.amount,
          ca.account_name
        FROM app.expenses e
        LEFT JOIN app.cash_accounts ca ON ca.id = e.account_id
        ${whereClause}
        ORDER BY e.expense_date DESC, e.id DESC
    `;

    const result = await executeSecureQuery(role, sql, params);
    return result.rows;
};

exports.getInventoryReport = async (role) => {
    const sql = `
        SELECT
          p.id AS property_id,
          p.title_no,
          p.location,
          p.block_no,
          p.lot_no,
          p.area_sqm,
          p.asking_price,
          p.status,
          p.is_archived,
          COUNT(pp.id)::int AS photo_count
        FROM app.properties p
        LEFT JOIN app.property_photos pp ON pp.property_id = p.id
        WHERE p.is_archived = FALSE
        GROUP BY p.id, p.title_no, p.location, p.block_no, p.lot_no, p.area_sqm, p.asking_price, p.status, p.is_archived
        ORDER BY p.id DESC
    `;

    const result = await executeSecureQuery(role, sql);
    return result.rows;
};
