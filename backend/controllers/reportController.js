const { executeSecureQuery } = require('../config/db');

const parseDateParam = (val) => {
    if (!val || typeof val !== 'string') return null;
    const trimmed = val.trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
};

// Fetch data from v_monthly_sales_report
exports.getMonthlySales = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.v_monthly_sales_report`);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Fetch data from v_agent_commissions
exports.getAgentCommissions = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.v_agent_commissions`);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.getSummary = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `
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
        res.json(result.rows[0]);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Sales report (supports optional ?from=YYYY-MM-DD&to=YYYY-MM-DD)
exports.getSalesReport = async (req, res) => {
    try {
        const fromDate = parseDateParam(req.query.from || req.query.start_date);
        const toDate = parseDateParam(req.query.to || req.query.end_date);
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

        const result = await executeSecureQuery(req.role, sql, params);
        const totalRevenue = result.rows.reduce((sum, r) => sum + Number(r.sale_price || 0), 0);
        const totalCommission = result.rows.reduce((sum, r) => sum + Number(r.commission_amount || 0), 0);

        res.json({
            rows: result.rows,
            summary: {
                total_sales: result.rows.length,
                total_revenue: totalRevenue,
                total_commission: totalCommission
            }
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Collections / payments report (supports optional ?from=YYYY-MM-DD&to=YYYY-MM-DD)
exports.getCollectionsReport = async (req, res) => {
    try {
        const fromDate = parseDateParam(req.query.from || req.query.start_date);
        const toDate = parseDateParam(req.query.to || req.query.end_date);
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

        const result = await executeSecureQuery(req.role, sql, params);
        const totalCollected = result.rows
            .filter((r) => String(r.status || '').toLowerCase() !== 'reversed')
            .reduce((sum, r) => sum + Number(r.amount || 0), 0);

        res.json({
            rows: result.rows,
            summary: {
                total_payments: result.rows.length,
                total_collected: totalCollected
            }
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Expenses report (supports optional ?from=YYYY-MM-DD&to=YYYY-MM-DD)
exports.getExpensesReport = async (req, res) => {
    try {
        const fromDate = parseDateParam(req.query.from || req.query.start_date);
        const toDate = parseDateParam(req.query.to || req.query.end_date);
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

        const result = await executeSecureQuery(req.role, sql, params);
        const totalExpenses = result.rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);

        res.json({
            rows: result.rows,
            summary: {
                total_records: result.rows.length,
                total_expenses: totalExpenses
            }
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Property inventory report
exports.getInventoryReport = async (req, res) => {
    try {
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

        const result = await executeSecureQuery(req.role, sql);
        const availableCount = result.rows.filter((r) => String(r.status || '').toLowerCase() === 'available').length;
        const reservedCount = result.rows.filter((r) => String(r.status || '').toLowerCase() === 'reserved').length;
        const soldCount = result.rows.filter((r) => String(r.status || '').toLowerCase() === 'sold').length;
        const totalValue = result.rows.reduce((sum, r) => sum + Number(r.asking_price || 0), 0);

        res.json({
            rows: result.rows,
            summary: {
                total_properties: result.rows.length,
                available: availableCount,
                reserved: reservedCount,
                sold: soldCount,
                total_inventory_value: totalValue
            }
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};