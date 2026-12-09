const { executeSecureQuery } = require('../config/db');

const RES_SELECT = `
    SELECT r.id, r.property_id, p.title_no, p.area_sqm, p.location, p.asking_price, p.status AS property_status,
           r.client_id, c.full_name AS client_name, c.contact_no AS client_contact,
           r.agent_id, a.name AS agent_name,
           r.status, r.reserved_by_role, r.reserved_at, r.expires_at, r.notes,
           r.cancelled_at, r.cancelled_by_role, r.converted_sale_id
      FROM app.reservations r
      JOIN app.properties p ON p.id = r.property_id
      JOIN app.clients c    ON c.id = r.client_id
      LEFT JOIN app.agents a ON a.id = r.agent_id`;

exports.reserveProperty = async (role, propertyId, clientId, agentId, expiresAt, notes) => {
    await executeSecureQuery(
        role,
        `CALL app.sp_reserve_property($1, $2, $3, $4, $5)`,
        [propertyId, clientId, agentId, expiresAt, notes]
    );
};

exports.cancelReservation = async (role, propertyId) => {
    await executeSecureQuery(role, `CALL app.sp_cancel_reservation($1)`, [propertyId]);
};

exports.getActiveReservationByProperty = async (role, propertyId, agentId = null) => {
    if (agentId !== null) {
        const result = await executeSecureQuery(
            role,
            RES_SELECT + ` WHERE r.property_id = $1 AND r.status = 'active' AND r.agent_id = $2`,
            [propertyId, agentId],
            agentId
        );
        return result.rows[0];
    }

    const result = await executeSecureQuery(
        role,
        RES_SELECT + ` WHERE r.property_id = $1 AND r.status = 'active'`,
        [propertyId]
    );
    return result.rows[0];
};

exports.listReservations = async (role, status, agentId = null) => {
    if (agentId !== null) {
        const result = await executeSecureQuery(
            role,
            RES_SELECT + ` WHERE r.status = $1 AND r.agent_id = $2 ORDER BY r.reserved_at DESC`,
            [status, agentId],
            agentId
        );
        return result.rows;
    }

    const result = await executeSecureQuery(
        role,
        RES_SELECT + ` WHERE r.status = $1 ORDER BY r.reserved_at DESC`,
        [status]
    );
    return result.rows;
};
