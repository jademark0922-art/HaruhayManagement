const { executeSecureQuery } = require('../config/db');

// Fetch data from v_monthly_sales_report
exports.getMonthlySales = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.v_monthly_sales_report`);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Fetch data from v_agent_commissions
exports.getAgentCommissions = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.v_agent_commissions`);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};