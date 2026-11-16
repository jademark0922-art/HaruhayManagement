const { executeSecureQuery } = require('../config/db');

exports.createSale = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot record sales' });
    
    const { property_id, client_id, agent_id, sale_price, commission_amount, payment_type, term_months } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_create_sale($1, $2, $3, $4, $5, $6, $7)`,
            [property_id, client_id, agent_id, sale_price, commission_amount, payment_type, term_months || 0]
        );
        res.json({ message: 'Sale recorded successfully and schedules generated!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 1. Get ONLY ACTIVE sales (is_archived = FALSE)
exports.getSales = async (req, res) => {
    try {
        const query = `
            SELECT s.*, c.full_name as client_name, p.title_no 
            FROM app.sales s
            JOIN app.clients c ON s.client_id = c.id
            JOIN app.properties p ON s.property_id = p.id
            WHERE s.is_archived = FALSE
        `;
        const result = await executeSecureQuery(req.role, query);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 2. Get ONLY ARCHIVED sales (is_archived = TRUE)
exports.getArchivedSales = async (req, res) => {
    try {
        const query = `
            SELECT s.*, c.full_name as client_name, p.title_no 
            FROM app.sales s
            JOIN app.clients c ON s.client_id = c.id
            JOIN app.properties p ON s.property_id = p.id
            WHERE s.is_archived = TRUE
        `;
        const result = await executeSecureQuery(req.role, query);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.archiveSale = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Only Admin or Treasurer can archive sales.' });
    }
    const { sale_id } = req.body;
    try {
        await executeSecureQuery(
            req.role,
            `UPDATE app.sales SET is_archived = TRUE WHERE id = $1`,
            [sale_id]
        );
        res.json({ message: 'Sale archived successfully!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

