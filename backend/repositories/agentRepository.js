const { executeSecureQuery } = require('../config/db');

const AGENT_COLS = 'id, name, contact_no, address, is_active, is_archived, status, approved_at';

// Uses role ('agent') + agentId so PostgreSQL RLS enforces agent isolation
exports.getAgentProfile = async (role, agentId) => {
    const result = await executeSecureQuery(
        role,
        `SELECT id, name, contact_no, address, is_active, status, approved_at
         FROM app.agents
         WHERE id = $1 AND is_archived = FALSE`,
        [agentId],
        agentId
    );
    return result.rows[0] || null;
};

exports.getAgentClients = async (role, agentId) => {
    const result = await executeSecureQuery(
        role,
        `SELECT id, full_name, contact_no, address, created_at, assigned_agent_id
         FROM app.clients
         WHERE assigned_agent_id = $1 AND is_archived = FALSE
         ORDER BY created_at DESC`,
        [agentId],
        agentId
    );
    return result.rows;
};

exports.getAgentProperties = async (role, agentId) => {
    const result = await executeSecureQuery(
        role,
        `SELECT DISTINCT ON (p.id)
                p.id, p.title_no, p.area_sqm, p.location, p.block_no, p.lot_no,
                p.description, p.asking_price, p.status, p.created_at,
                s.client_id AS sold_to_client_id,
                c.full_name AS sold_to_client_name,
                s.sale_price AS sold_price
         FROM app.properties p
         INNER JOIN app.sales s ON s.property_id = p.id
         LEFT JOIN app.clients c ON c.id = s.client_id
         WHERE s.agent_id = $1 AND s.is_archived = FALSE AND p.is_archived = FALSE
         ORDER BY p.id, s.id DESC, p.created_at DESC`,
        [agentId],
        agentId
    );
    return result.rows;
};

exports.getAgents = async (role) => {
    const result = await executeSecureQuery(
        role,
        `SELECT ${AGENT_COLS} FROM app.agents WHERE is_archived = FALSE AND status = 'approved' ORDER BY name`
    );
    return result.rows;
};

exports.getArchivedAgents = async (role) => {
    const result = await executeSecureQuery(
        role,
        `SELECT ${AGENT_COLS} FROM app.agents WHERE is_archived = TRUE ORDER BY name`
    );
    return result.rows;
};

exports.getPendingAgents = async (role) => {
    const result = await executeSecureQuery(
        role,
        `SELECT ${AGENT_COLS} FROM app.agents WHERE status = 'pending' AND is_archived = FALSE ORDER BY id`
    );
    return result.rows;
};

exports.archiveAgent = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_archive_agent($1)`, [id]);
};

exports.restoreAgent = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_restore_agent($1)`, [id]);
};

exports.approveAgent = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_approve_agent($1)`, [id]);
};

exports.rejectAgent = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_reject_agent($1)`, [id]);
};

exports.setAgentPassword = async (role, id, passwordHash) => {
    await executeSecureQuery(role, `CALL app.sp_set_agent_password($1, $2)`, [id, passwordHash]);
};

exports.updateAgent = async (role, id, name, address, contactNo) => {
    const result = await executeSecureQuery(
        role,
        `UPDATE app.agents SET name = $1, address = $2, contact_no = $3
         WHERE id = $4 AND is_archived = FALSE
         RETURNING ${AGENT_COLS}`,
        [name, address, contactNo, id]
    );
    return result.rows[0] || null;
};
