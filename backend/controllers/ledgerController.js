const { executeSecureQuery } = require('../config/db');

// View the total cash balance for each account (Cash on Hand vs Cash in Bank)
exports.getCashBalances = async (req, res) => {
    try {
        // The balance of each account comes from a PostgreSQL function.
        const query = `
            SELECT
                a.id,
                a.account_name,
                app.fn_get_account_balance(a.id) AS current_balance
            FROM app.cash_accounts a
            ORDER BY a.id
        `;
        const result = await executeSecureQuery(req.role, query);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};