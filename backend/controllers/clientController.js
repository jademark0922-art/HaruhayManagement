const { executeSecureQuery } = require('../config/db');

exports.createClient = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot create clients' });
    const { full_name, contact_no, address } = req.body;
    let assigned_agent_id = null;
    if (req.body.assigned_agent_id !== undefined && req.body.assigned_agent_id !== null) {
        assigned_agent_id = parseInt(req.body.assigned_agent_id);
        if (!Number.isInteger(assigned_agent_id)) return res.status(400).json({ error: 'Invalid assigned_agent_id' });
    }

    try {
        const result = await executeSecureQuery(
            req.role,
            `INSERT INTO app.clients (full_name, contact_no, address, assigned_agent_id) VALUES ($1, $2, $3, $4) RETURNING *`,
            [full_name, contact_no, address, assigned_agent_id]
        );
        res.json({ message: 'Client created!', client: result.rows[0] });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};

// Fetch ONLY Active Clients
exports.getClients = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT c.*, a.name AS assigned_agent_name FROM app.clients c LEFT JOIN app.agents a ON a.id = c.assigned_agent_id WHERE c.is_archived = FALSE ORDER BY c.id`);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Fetch ONLY Archived Clients
exports.getArchivedClients = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT c.*, a.name AS assigned_agent_name FROM app.clients c LEFT JOIN app.agents a ON a.id = c.assigned_agent_id WHERE c.is_archived = TRUE ORDER BY c.id`);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Archive a client (admin or treasurer). Blocked while the client has an active sale.
exports.archiveClient = async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid client id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_archive_client($1)`, [id]);
        res.json({ message: 'Client archived.' });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};


// Restore an archived client (admin or treasurer).
exports.restoreClient = async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid client id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_restore_client($1)`, [id]);
        res.json({ message: 'Client restored.' });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};

exports.updateClient = async (req, res) => {
    const id = parseInt(req.params.id);
    const { full_name, contact_no, address } = req.body;
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid client id' });

    try {
        const { executeSecureQuery } = require('../config/db'); // adjust path if needed
        // ⚠️ Note: Because of RLS, you must ensure your role is set. 
        // executeSecureQuery should handle passing req.role to the DB connection.
        const result = await executeSecureQuery(req.role, 
            'UPDATE app.clients SET full_name = $1, contact_no = $2, address = $3 WHERE id = $4 RETURNING *',
            [full_name, contact_no, address, id]
        );
        
        if (result.rowCount === 0) return res.status(404).json({ error: 'Client not found' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};


// Assign a client to an agent (or clear it with agent_id: null).
exports.assignAgent = async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid client id' });
    let agent_id = null;
    if (req.body?.agent_id !== undefined && req.body.agent_id !== null) {
        agent_id = parseInt(req.body.agent_id);
        if (!Number.isInteger(agent_id)) return res.status(400).json({ error: 'Invalid agent_id' });
    }
    try {
        const result = await executeSecureQuery(
            req.role,
            `UPDATE app.clients SET assigned_agent_id = $2 WHERE id = $1 AND is_archived = FALSE RETURNING id, full_name, assigned_agent_id`,
            [id, agent_id]
        );
        if (result.rowCount === 0) return res.status(404).json({ error: 'Client not found or archived.' });
        res.json({ message: agent_id === null ? 'Agent assignment cleared.' : 'Client assigned to agent.', client: result.rows[0] });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};