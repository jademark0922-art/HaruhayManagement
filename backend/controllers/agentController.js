const AGENT_COLS = 'id, name, contact_no, address, is_active, is_archived, status, approved_at';
const { executeSecureQuery } = require('../config/db');

const parsePositiveId = (val) => {
    if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
        const n = Number(val.trim());
        return Number.isSafeInteger(n) && n > 0 ? n : null;
    }
    return Number.isInteger(val) && val > 0 ? val : null;
};

// Fetch logged-in agent's own profile, assigned clients, and assigned properties
exports.getMyAgentDashboard = async (req, res) => {
    if (req.role !== 'agent' || !req.agentId) {
        return res.status(403).json({ error: 'Agent access only.' });
    }

    const agentId = parsePositiveId(req.agentId);
    if (!agentId) {
        return res.status(400).json({ error: 'Invalid agent id.' });
    }

    try {
        // Uses req.role ('agent') + agentId so PostgreSQL RLS enforces agent isolation
        const [agentRes, clientsRes, propertiesRes] = await Promise.all([
            executeSecureQuery(
                req.role,
                `SELECT id, name, contact_no, address, is_active, status, approved_at
                 FROM app.agents
                 WHERE id = $1 AND is_archived = FALSE`,
                [agentId],
                agentId
            ),
            executeSecureQuery(
                req.role,
                `SELECT id, full_name, contact_no, address, created_at, assigned_agent_id
                 FROM app.clients
                 WHERE assigned_agent_id = $1 AND is_archived = FALSE
                 ORDER BY created_at DESC`,
                [agentId],
                agentId
            ),
            executeSecureQuery(
                req.role,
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
            )
        ]);

        return res.json({
            agent: agentRes.rows[0] || null,
            clients: clientsRes.rows,
            properties: propertiesRes.rows
        });
    } catch (err) {
        return res.status(err.status || 500).json({ error: err.message });
    }
};

// Fetch ONLY Active Agents
exports.getAgents = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT ${AGENT_COLS} FROM app.agents WHERE is_archived = FALSE AND status = 'approved' ORDER BY name`);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Fetch ONLY Archived Agents
exports.getArchivedAgents = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT ${AGENT_COLS} FROM app.agents WHERE is_archived = TRUE ORDER BY name`);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Archive an agent (admin or treasurer)
exports.archiveAgent = async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_archive_agent($1)`, [id]);
        res.json({ message: 'Agent archived.' });
    } catch (err) {
        res.status(err.status || (err.code === 'P0001' ? 400 : 500)).json({ error: err.message });
    }
};

// Restore an archived agent (admin or treasurer).
exports.restoreAgent = async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_restore_agent($1)`, [id]);
        res.json({ message: 'Agent restored.' });
    } catch (err) {
        res.status(err.status || (err.code === 'P0001' ? 400 : 500)).json({ error: err.message });
    }
};

exports.getPendingAgents = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role,
            `SELECT ${AGENT_COLS} FROM app.agents WHERE status = 'pending' AND is_archived = FALSE ORDER BY id`);
        res.json(result.rows);
    } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const decide = (proc, message) => async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await executeSecureQuery(req.role, `CALL app.${proc}($1)`, [id]);
        res.json({ message });
    } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};
exports.approveAgent = decide('sp_approve_agent', 'Agent approved.');
exports.rejectAgent  = decide('sp_reject_agent', 'Agent rejected.');

exports.setAgentPassword = async (req, res) => {
    const bcrypt = require('bcryptjs');
    const id = parsePositiveId(req.params.id);
    const password = req.body?.password;
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ error: 'Password must be 8 to 72 characters.' });
    }
    try {
        const hash = await bcrypt.hash(password, 10);
        await executeSecureQuery(req.role, `CALL app.sp_set_agent_password($1, $2)`, [id, hash]);
        res.json({ message: 'Agent password set.' });
    } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

// Update an agent's name, address and contact number (admin or treasurer)
exports.updateAgent = async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
    const contact_no = typeof req.body?.contact_no === 'string' ? req.body.contact_no.trim() : '';

    if (name.length < 2 || name.length > 100) return res.status(400).json({ error: 'Name must be 2 to 100 characters.' });
    if (address.length > 200) return res.status(400).json({ error: 'Address must be 200 characters or less.' });
    const digits = contact_no.replace(/\D/g, '');
    if (contact_no.length > 30 || digits.length < 7 || digits.length > 15) {
        return res.status(400).json({ error: 'Contact number must have 7 to 15 digits.' });
    }

    try {
        const result = await executeSecureQuery(req.role,
            `UPDATE app.agents SET name = $1, address = $2, contact_no = $3
             WHERE id = $4 AND is_archived = FALSE
             RETURNING ${AGENT_COLS}`,
            [name, address || null, contact_no, id]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'Agent not found or archived.' });
        res.json({ message: 'Agent updated.', agent: result.rows[0] });
    } catch (err) {
        if (err.status === 409) return res.status(409).json({ error: 'That contact number is already used by another agent.' });
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Archive an agent (admin or treasurer)
exports.archiveAgent = async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_archive_agent($1)`, [id]);
        res.json({ message: 'Agent archived.' });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};


// Restore an archived agent (admin or treasurer).
exports.restoreAgent = async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_restore_agent($1)`, [id]);
        res.json({ message: 'Agent restored.' });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};