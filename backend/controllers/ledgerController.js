const { executeSecureQuery } = require('../config/db');

// View the total cash balance for each account (Cash on Hand vs Cash in Bank)
exports.getCashBalances = async (req, res) => {
    try {
        const query = `
            SELECT 
                a.id, 
                a.account_name, 
                COALESCE(SUM(l.amount), 0) AS current_balance
            FROM app.cash_accounts a
            LEFT JOIN app.ledger_entries l ON a.id = l.account_id
            GROUP BY a.id, a.account_name
        `;
        const result = await executeSecureQuery(req.role, query);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};