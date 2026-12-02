const { executeSecureQuery } = require('../config/db');

exports.createSale = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot record sales' });

    // agent_id is optional: when left out, the agent the client is assigned to is used.
    // staff_id (the staff who handled the visit) is required.
    const { property_id, client_id, agent_id, staff_id, sale_price, commission_amount, payment_type, term_months } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_create_sale($1, $2, $3, $4, $5, $6, $7, $8)`,
            [property_id, client_id, agent_id ?? null, sale_price, commission_amount, payment_type, term_months || 0, staff_id ?? null]
        );
        res.json({ message: 'Sale recorded successfully and schedules generated!' });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};

// 1. Get ONLY ACTIVE sales (is_archived = FALSE)
exports.getSales = async (req, res) => {
    try {
        const query = `
            SELECT s.*, c.full_name as client_name, p.title_no,
                   a.name AS agent_name, st.full_name AS staff_name
            FROM app.sales s
            JOIN app.clients c ON s.client_id = c.id
            JOIN app.properties p ON s.property_id = p.id
            LEFT JOIN app.agents a ON a.id = s.agent_id
            LEFT JOIN app.staff st ON st.id = s.staff_id
            WHERE s.is_archived = FALSE
        `;
        const result = await executeSecureQuery(req.role, query);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// 2. Get ONLY ARCHIVED sales (is_archived = TRUE)
exports.getArchivedSales = async (req, res) => {
    try {
        const query = `
            SELECT s.*, c.full_name as client_name, p.title_no,
                   a.name AS agent_name, st.full_name AS staff_name
            FROM app.sales s
            JOIN app.clients c ON s.client_id = c.id
            JOIN app.properties p ON s.property_id = p.id
            LEFT JOIN app.agents a ON a.id = s.agent_id
            LEFT JOIN app.staff st ON st.id = s.staff_id
            WHERE s.is_archived = TRUE
        `;
        const result = await executeSecureQuery(req.role, query);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.archiveSale = async (req, res) => {
        const id = parseInt(req.params.id ?? req.body?.sale_id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid sale id' });

    try {
        const { executeSecureQuery } = require('../config/db');
        
        // Calls the stored procedure from 09_archive_delete.sql
        await executeSecureQuery(req.role, `CALL app.sp_archive_sale($1)`, [id]);
        
        res.json({ message: 'Sale archived successfully.' });
    } catch (err) {
        // P0001 is the PostgreSQL error code for custom RAISE EXCEPTION
        const status = err.code === 'P0001' ? 400 : 500;
        res.status(status).json({ error: err.message });
    }
};

// Restore an archived sale (admin or treasurer). The lot, client and agent must not be archived.
exports.restoreSale = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Only Admin or Treasurer can restore sales.' });
    }
    const sale_id = parseInt(req.body?.sale_id);
    if (!Number.isInteger(sale_id)) return res.status(400).json({ error: 'Invalid sale_id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_restore_sale($1)`, [sale_id]);
        res.json({ message: 'Sale restored.' });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};

// 3. Get the specific remaining balance for a client's sale
exports.getClientBalance = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Agents cannot view financial data.' });
    }

    const sale_id = parseInt(req.params.sale_id);
    if (!Number.isInteger(sale_id)) return res.status(400).json({ error: 'Invalid sale id' });

    try {
        // The money numbers come from PostgreSQL functions.
        const query = `
            SELECT
                s.id AS sale_id,
                c.full_name AS client_name,
                p.title_no AS property_title,
                s.sale_price,
                s.sale_price - app.fn_get_remaining_balance(s.id) AS total_paid,
                app.fn_get_remaining_balance(s.id) AS remaining_balance,
                app.fn_count_pending_schedules(s.id) AS pending_installments
            FROM app.sales s
            JOIN app.clients c ON s.client_id = c.id
            JOIN app.properties p ON s.property_id = p.id
            WHERE s.id = $1;
        `;

        const result = await executeSecureQuery(req.role, query, [sale_id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Sale not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.getSchedules = async (req, res) => {
    const sale_id = parseInt(req.params.sale_id);
    if (!Number.isInteger(sale_id)) return res.status(400).json({ error: 'Invalid sale id' });
    try {
        const result = await executeSecureQuery(
            req.role,
            `SELECT id, sale_id, due_date, amount_due, status
               FROM app.payment_schedules WHERE sale_id = $1 ORDER BY due_date, id`,
            [sale_id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};