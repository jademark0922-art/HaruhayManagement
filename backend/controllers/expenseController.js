const { executeSecureQuery } = require('../config/db');
const { parsePositiveInt, parsePositiveNumber, isNonEmptyString, sendError } = require('../utils/validation');

// Record an expense
exports.recordExpense = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot record expenses' });

    if (!isNonEmptyString(req.body?.category, 100)) {
        return res.status(400).json({ error: 'category is required (max 100 characters).' });
    }
    const amount = parsePositiveNumber(req.body?.amount);
    const account_id = parsePositiveInt(req.body?.account_id);
    if (!amount) return res.status(400).json({ error: 'amount must be greater than 0.' });
    if (!account_id) return res.status(400).json({ error: 'Valid account_id is required.' });

    const description = typeof req.body?.description === 'string' ? req.body.description.trim() || null : null;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_record_expense($1, $2, $3, $4)`,
            [req.body.category.trim(), amount, description, account_id]
        );
        res.json({ message: 'Expense recorded and posted to ledger!' });
    } catch (err) {
        sendError(res, err);
    }
};

// View all expenses
exports.getExpenses = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.expenses ORDER BY created_at DESC`);
        res.json(result.rows);
    } catch (err) {
        sendError(res, err);
    }
};