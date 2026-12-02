const { executeSecureQuery } = require('../config/db');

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