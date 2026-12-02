const { executeSecureQuery } = require('../config/db');

// Record a client payment
exports.recordPayment = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot record payments' });
    const { sale_id, schedule_id, amount, account_id } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_record_payment($1, $2, $3, $4)`,
            [sale_id, schedule_id, amount, account_id]
        );
        res.json({ message: 'Payment recorded and posted to ledger!' });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// View all payments
exports.getPayments = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.payments ORDER BY created_at DESC`);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Reverse a mistaken payment
exports.reversePayment = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot reverse payments' });
    
    const { payment_id, reason } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_reverse_payment($1, $2)`,
            [payment_id, reason]
        );
        res.json({ message: 'Payment reversed successfully. You can now enter the correct amount.' });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};