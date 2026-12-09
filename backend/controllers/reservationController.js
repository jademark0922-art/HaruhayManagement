const reservationRepository = require('../repositories/reservationRepository');
const { parsePositiveInt } = require('../utils/validation');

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
        await reservationRepository.reserveProperty(req.role, propertyId, clientId, agentId, expiresAt, notes || null);
        const reservation = await reservationRepository.getActiveReservationByProperty(req.role, propertyId);
        res.status(201).json({ message: 'Lot reserved.', reservation });
    } catch (err) { fail(res, err); }
};

// PUT /api/properties/:id/cancel-reservation
exports.cancel = async (req, res) => {
    const propertyId = parseInt(req.params.id);
    if (!Number.isInteger(propertyId)) return res.status(400).json({ error: 'Invalid property id' });
    try {
        await reservationRepository.cancelReservation(req.role, propertyId);
        res.json({ message: 'Reservation cancelled. The lot is available again.' });
    } catch (err) { fail(res, err); }
};

// GET /api/properties/:id/reservation  (active reservation, or null)
exports.getReservation = async (req, res) => {
    const propertyId = parseInt(req.params.id);
    if (!Number.isInteger(propertyId)) return res.status(400).json({ error: 'Invalid property id' });
    try {
        if (req.role === 'agent') {
            const agentId = parsePositiveInt(req.agentId);
            if (!agentId) return res.status(403).json({ error: 'Agent access only.' });

            const reservation = await reservationRepository.getActiveReservationByProperty(req.role, propertyId, agentId);
            return res.json({ reservation: reservation || null });
        }

        const reservation = await reservationRepository.getActiveReservationByProperty(req.role, propertyId);
        res.json({ reservation: reservation || null });
    } catch (err) { fail(res, err); }
};

// GET /api/properties/reservations?status=active|cancelled|expired|converted
exports.listReservations = async (req, res) => {
    const status = req.query.status || 'active';
    if (!['active', 'cancelled', 'expired', 'converted'].includes(status)) {
        return res.status(400).json({ error: 'status must be active, cancelled, expired or converted.' });
    }
    try {
        if (req.role === 'agent') {
            const agentId = parsePositiveInt(req.agentId);
            if (!agentId) return res.status(403).json({ error: 'Agent access only.' });

            const rows = await reservationRepository.listReservations(req.role, status, agentId);
            return res.json(rows);
        }

        const rows = await reservationRepository.listReservations(req.role, status);
        res.json(rows);
    } catch (err) { fail(res, err); }
};
