const { executeSecureQuery } = require('../config/db');

exports.createClient = async (role, fullName, contactNo, address, assignedAgentId) => {
    const result = await executeSecureQuery(
        role,
        `INSERT INTO app.clients (full_name, contact_no, address, assigned_agent_id) VALUES ($1, $2, $3, $4) RETURNING *`,
        [fullName, contactNo, address, assignedAgentId]
    );
    return result.rows[0];
};

exports.getClients = async (role) => {
    const result = await executeSecureQuery(
        role,
        `SELECT c.*, a.name AS assigned_agent_name FROM app.clients c LEFT JOIN app.agents a ON a.id = c.assigned_agent_id WHERE c.is_archived = FALSE ORDER BY c.id`
    );
    return result.rows;
};

exports.getArchivedClients = async (role) => {
    const result = await executeSecureQuery(
        role,
        `SELECT c.*, a.name AS assigned_agent_name FROM app.clients c LEFT JOIN app.agents a ON a.id = c.assigned_agent_id WHERE c.is_archived = TRUE ORDER BY c.id`
    );
    return result.rows;
};

exports.archiveClient = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_archive_client($1)`, [id]);
};

exports.restoreClient = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_restore_client($1)`, [id]);
};

exports.updateClient = async (role, id, fullName, contactNo, address, agentId, hasAgent) => {
    const result = await executeSecureQuery(
        role,
        `UPDATE app.clients
            SET full_name = $1, contact_no = $2, address = $3,
                assigned_agent_id = CASE WHEN $5::boolean THEN $4::bigint ELSE assigned_agent_id END
          WHERE id = $6 AND is_archived = FALSE
      RETURNING *`,
        [fullName, contactNo, address, agentId, hasAgent, id]
    );
    return result.rows[0] || null;
};

exports.assignAgent = async (role, id, agentId) => {
    const result = await executeSecureQuery(
        role,
        `UPDATE app.clients SET assigned_agent_id = $2 WHERE id = $1 AND is_archived = FALSE RETURNING id, full_name, assigned_agent_id`,
        [id, agentId]
    );
    return result.rows[0] || null;
};
