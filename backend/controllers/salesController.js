const { executeSecureQuery } = require('../config/db');
const { parsePositiveInt, parsePositiveNumber, isNonEmptyString, sendError } = require('../utils/validation');

exports.createSale = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot record sales' });

    const property_id = parsePositiveInt(req.body?.property_id);
    const client_id = parsePositiveInt(req.body?.client_id);
    const sale_price = parsePositiveNumber(req.body?.sale_price);
    const rawCommission = req.body?.commission_amount;
    const commission_amount = rawCommission === 0 || rawCommission === '0' ? 0 : parsePositiveNumber(rawCommission);

    const rawAgentId = req.body?.agent_id;
    const agent_id = (rawAgentId === undefined || rawAgentId === null || rawAgentId === '')
        ? null
        : parsePositiveInt(rawAgentId);

    const rawStaffId = req.body?.staff_id;
    const staff_id = (rawStaffId === undefined || rawStaffId === null || rawStaffId === '')
        ? null
        : parsePositiveInt(rawStaffId);

    const payment_type = isNonEmptyString(req.body?.payment_type, 50) ? req.body.payment_type.trim() : null;
    const term_months = req.body?.term_months ? parseInt(req.body.term_months, 10) : 0;

    if (!property_id) return res.status(400).json({ error: 'Valid property_id is required.' });
    if (!client_id) return res.status(400).json({ error: 'Valid client_id is required.' });
    if (!sale_price) return res.status(400).json({ error: 'sale_price must be greater than 0.' });
    if (commission_amount === null || commission_amount < 0) {
        return res.status(400).json({ error: 'commission_amount must be 0 or greater.' });
    }
    if (!payment_type) return res.status(400).json({ error: 'payment_type is required.' });
    if (!Number.isInteger(term_months) || term_months < 0) {
        return res.status(400).json({ error: 'term_months must be 0 or a positive integer.' });
    }
    if (rawAgentId !== undefined && rawAgentId !== null && rawAgentId !== '' && !agent_id) {
        return res.status(400).json({ error: 'Invalid agent_id.' });
    }
    if (rawStaffId !== undefined && rawStaffId !== null && rawStaffId !== '' && !staff_id) {
        return res.status(400).json({ error: 'Invalid staff_id.' });
    }

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_create_sale($1, $2, $3, $4, $5, $6, $7, $8)`,
            [property_id, client_id, agent_id, sale_price, commission_amount, payment_type, term_months, staff_id]
        );
        res.status(201).json({ message: 'Sale recorded successfully and schedules generated!' });
    } catch (err) {
        sendError(res, err);
    }
};

// 1. Get ONLY ACTIVE sales (is_archived = FALSE); scoped by req.agentId when req.role === 'agent'
exports.getSales = async (req, res) => {
    try {
        if (req.role === 'agent') {
            const agentId = parsePositiveInt(req.agentId);
            if (!agentId) {
                return res.status(403).json({ error: 'Agent access only.' });
            }

            const query = `
                SELECT s.id, s.property_id, s.client_id, s.agent_id, s.sale_price, s.sale_date, s.created_at,
                       c.full_name AS client_name, p.title_no, p.area_sqm,
                       a.name AS agent_name
                FROM app.sales s
                JOIN app.clients c ON s.client_id = c.id
                JOIN app.properties p ON s.property_id = p.id
                LEFT JOIN app.agents a ON a.id = s.agent_id
                WHERE s.is_archived = FALSE
                  AND s.agent_id = $1
            `;
            const result = await executeSecureQuery(req.role, query, [agentId], agentId);
            return res.json(result.rows);
        }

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
        sendError(res, err);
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
        sendError(res, err);
    }
};

exports.archiveSale = async (req, res) => {
    const id = parsePositiveInt(req.params.id ?? req.body?.sale_id);
    if (!id) return res.status(400).json({ error: 'Invalid sale id' });

    try {
        await executeSecureQuery(req.role, `CALL app.sp_archive_sale($1)`, [id]);
        res.json({ message: 'Sale archived successfully.' });
    } catch (err) {
        sendError(res, err);
    }
};

// Restore an archived sale (admin or treasurer). The lot, client and agent must not be archived.
exports.restoreSale = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Only Admin or Treasurer can restore sales.' });
    }
    const sale_id = parsePositiveInt(req.params.id ?? req.body?.sale_id);
    if (!sale_id) return res.status(400).json({ error: 'Invalid sale_id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_restore_sale($1)`, [sale_id]);
        res.json({ message: 'Sale restored.' });
    } catch (err) {
        sendError(res, err);
    }
};

// Reverse an accidental sale: archive the sale and return its property to available status
exports.reverseSale = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Only Admin or Treasurer can reverse sales.' });
    }

    const saleId = parsePositiveInt(req.params.id ?? req.body?.sale_id);
    if (!saleId) {
        return res.status(400).json({ error: 'Invalid sale id.' });
    }

    try {
        const saleResult = await executeSecureQuery(
            req.role,
            `SELECT id, property_id FROM app.sales WHERE id = $1`,
            [saleId]
        );

        if (saleResult.rows.length === 0) {
            return res.status(404).json({ error: 'Sale not found.' });
        }

        const propertyId = parsePositiveInt(saleResult.rows[0].property_id);

        await executeSecureQuery(
            req.role,
            `CALL app.sp_archive_sale($1)`,
            [saleId]
        );

        if (propertyId) {
            await executeSecureQuery(
                req.role,
                `UPDATE app.properties SET status = 'available', is_archived = FALSE WHERE id = $1`,
                [propertyId]
            );
        }

        res.json({
            message: 'Sale reversed (archived) and property set back to available.',
            sale_id: saleId,
            property_id: propertyId,
        });
    } catch (err) {
        sendError(res, err);
    }
};

// 3. Get the specific remaining balance for a client's sale
exports.getClientBalance = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Agents cannot view financial data.' });
    }

    const sale_id = parsePositiveInt(req.params.sale_id);
    if (!sale_id) return res.status(400).json({ error: 'Invalid sale id' });

    try {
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
        sendError(res, err);
    }
};

exports.getSchedules = async (req, res) => {
    const sale_id = parsePositiveInt(req.params.sale_id);
    if (!sale_id) return res.status(400).json({ error: 'Invalid sale id' });
    try {
        const result = await executeSecureQuery(
            req.role,
            `SELECT id, sale_id, due_date, amount_due, status
               FROM app.payment_schedules WHERE sale_id = $1 ORDER BY due_date, id`,
            [sale_id]
        );
        res.json(result.rows);
    } catch (err) {
        sendError(res, err);
    }
};