const { executeSecureQuery } = require('../config/db');
const { parsePositiveInt, parsePositiveNumber, isNonEmptyString, sendError } = require('../utils/validation');

// Record a client payment
exports.recordPayment = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot record payments' });

    const sale_id = parsePositiveInt(req.body?.sale_id);
    const account_id = parsePositiveInt(req.body?.account_id);
    const amount = parsePositiveNumber(req.body?.amount);
    const rawScheduleId = req.body?.schedule_id;
    const schedule_id = (rawScheduleId === undefined || rawScheduleId === null || rawScheduleId === '')
        ? null
        : parsePositiveInt(rawScheduleId);

    if (!sale_id) return res.status(400).json({ error: 'Valid sale_id is required.' });
    if (!account_id) return res.status(400).json({ error: 'Valid account_id is required.' });
    if (!amount) return res.status(400).json({ error: 'amount must be greater than 0.' });
    if (rawScheduleId !== undefined && rawScheduleId !== null && rawScheduleId !== '' && !schedule_id) {
        return res.status(400).json({ error: 'Invalid schedule_id.' });
    }

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_record_payment($1, $2, $3, $4)`,
            [sale_id, schedule_id, amount, account_id]
        );
        res.json({ message: 'Payment recorded and posted to ledger!' });
    } catch (err) {
        sendError(res, err);
    }
};

// View all payments
exports.getPayments = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.payments ORDER BY created_at DESC`);
        res.json(result.rows);
    } catch (err) {
        sendError(res, err);
    }
};

// Reverse a mistaken payment
exports.reversePayment = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot reverse payments' });

    const payment_id = parsePositiveInt(req.body?.payment_id);
    if (!payment_id) return res.status(400).json({ error: 'Valid payment_id is required.' });
    if (!isNonEmptyString(req.body?.reason, 300)) {
        return res.status(400).json({ error: 'A reversal reason is required (max 300 characters).' });
    }

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_reverse_payment($1, $2)`,
            [payment_id, req.body.reason.trim()]
        );
        res.json({ message: 'Payment reversed successfully. You can now enter the correct amount.' });
    } catch (err) {
        sendError(res, err);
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
        res.status(500).json({ error: err.message });
    }
};