const { executeSecureQuery } = require('../config/db');

const RES_SELECT = `
    SELECT r.id, r.property_id, p.title_no, p.location,
           r.client_id, c.full_name AS client_name, c.contact_no AS client_contact,
           r.agent_id, a.name AS agent_name,
           r.status, r.reserved_by_role, r.reserved_at, r.expires_at, r.notes,
           r.cancelled_at, r.cancelled_by_role, r.converted_sale_id
      FROM app.reservations r
      JOIN app.properties p ON p.id = r.property_id
      JOIN app.clients c    ON c.id = r.client_id
      LEFT JOIN app.agents a ON a.id = r.agent_id`;

const fail = (res, err) => res.status(err.status || 500).json({ error: err.message });

// POST /api/properties/:id/reserve
exports.reserve = async (req, res) => {
    const propertyId = parseInt(req.params.id);
    const clientId = parseInt(req.body?.client_id);
    const agentId = req.body?.agent_id == null ? null : parseInt(req.body.agent_id);
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    let expiresAt = null;

    if (!Number.isInteger(propertyId)) return res.status(400).json({ error: 'Invalid property id' });
    if (!Number.isInteger(clientId)) return res.status(400).json({ error: 'client_id is required.' });
    if (agentId !== null && !Number.isInteger(agentId)) return res.status(400).json({ error: 'Invalid agent_id.' });
    if (notes.length > 300) return res.status(400).json({ error: 'Notes must be 300 characters or less.' });
    if (req.body?.expires_at) {
        const d = new Date(req.body.expires_at);
        if (isNaN(d.getTime())) return res.status(400).json({ error: 'expires_at is not a valid date.' });
        expiresAt = d.toISOString();
    }

    try {
        await executeSecureQuery(req.role, `CALL app.sp_reserve_property($1, $2, $3, $4, $5)`,
            [propertyId, clientId, agentId, expiresAt, notes || null]);
        const r = await executeSecureQuery(req.role,
            RES_SELECT + ` WHERE r.property_id = $1 AND r.status = 'active'`, [propertyId]);
        res.status(201).json({ message: 'Lot reserved.', reservation: r.rows[0] });
    } catch (err) { fail(res, err); }
};

// PUT /api/properties/:id/cancel-reservation
exports.cancel = async (req, res) => {
    const propertyId = parseInt(req.params.id);
    if (!Number.isInteger(propertyId)) return res.status(400).json({ error: 'Invalid property id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_cancel_reservation($1)`, [propertyId]);
        res.json({ message: 'Reservation cancelled. The lot is available again.' });
    } catch (err) { fail(res, err); }
};

// GET /api/properties/:id/reservation  (active reservation, or null)
exports.getReservation = async (req, res) => {
    const propertyId = parseInt(req.params.id);
    if (!Number.isInteger(propertyId)) return res.status(400).json({ error: 'Invalid property id' });
    try {
        const r = await executeSecureQuery(req.role,
            RES_SELECT + ` WHERE r.property_id = $1 AND r.status = 'active'`, [propertyId]);
        res.json({ reservation: r.rows[0] || null });
    } catch (err) { fail(res, err); }
};

// GET /api/properties/reservations?status=active|cancelled|expired|converted
exports.listReservations = async (req, res) => {
    const status = req.query.status || 'active';
    if (!['active', 'cancelled', 'expired', 'converted'].includes(status)) {
        return res.status(400).json({ error: 'status must be active, cancelled, expired or converted.' });
    }
    try {
        const r = await executeSecureQuery(req.role,
            RES_SELECT + ` WHERE r.status = $1 ORDER BY r.reserved_at DESC`, [status]);
        res.json(r.rows);
    } catch (err) { fail(res, err); }
};
