const AGENT_COLS = 'id, name, contact_no, address, is_active, is_archived, status, approved_at';
const { executeSecureQuery } = require('../config/db');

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

exports.getPendingAgents = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role,
            `SELECT ${AGENT_COLS} FROM app.agents WHERE status = 'pending' AND is_archived = FALSE ORDER BY id`);
        res.json(result.rows);
    } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const decide = (proc, message) => async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await executeSecureQuery(req.role, `CALL app.${proc}($1)`, [id]);
        res.json({ message });
    } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};
exports.approveAgent = decide('sp_approve_agent', 'Agent approved.');
exports.rejectAgent  = decide('sp_reject_agent', 'Agent rejected.');

exports.setAgentPassword = async (req, res) => {
    const bcrypt = require('bcryptjs');
    const id = parseInt(req.params.id);
    const password = req.body?.password;
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid agent id' });
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ error: 'Password must be 8 to 72 characters.' });
    }
    try {
        const hash = await bcrypt.hash(password, 10);
        await executeSecureQuery(req.role, `CALL app.sp_set_agent_password($1, $2)`, [id, hash]);
        res.json({ message: 'Agent password set.' });
    } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};