const { executeSecureQuery } = require('../config/db');

// Record an expense
exports.recordExpense = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot record expenses' });
    const { category, amount, description, account_id } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_record_expense($1, $2, $3, $4)`,
            [category, amount, description, account_id]
        );
        res.json({ message: 'Expense recorded and posted to ledger!' });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// View all expenses
exports.getExpenses = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.expenses ORDER BY created_at DESC`);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};