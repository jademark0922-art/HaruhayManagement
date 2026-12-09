const bcrypt = require('bcryptjs');
const agentRepository = require('../repositories/agentRepository');
const { parsePositiveInt, sendError } = require('../utils/validation');

// Fetch logged-in agent's own profile, assigned clients, and assigned properties
exports.getMyAgentDashboard = async (req, res) => {
    if (req.role !== 'agent' || !req.agentId) {
        return res.status(403).json({ error: 'Agent access only.' });
    }

    const agentId = parsePositiveInt(req.agentId);
    if (!agentId) {
        return res.status(400).json({ error: 'Invalid agent id.' });
    }

    try {
        const [agent, clients, properties] = await Promise.all([
            agentRepository.getAgentProfile(req.role, agentId),
            agentRepository.getAgentClients(req.role, agentId),
            agentRepository.getAgentProperties(req.role, agentId)
        ]);

        return res.json({ agent, clients, properties });
    } catch (err) {
        return res.status(err.status || 500).json({ error: err.message });
    }
};

// Fetch ONLY Active Agents
exports.getAgents = async (req, res) => {
    try {
        const rows = await agentRepository.getAgents(req.role);
        res.json(rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Fetch ONLY Archived Agents
exports.getArchivedAgents = async (req, res) => {
    try {
        const rows = await agentRepository.getArchivedAgents(req.role);
        res.json(rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Archive an agent (admin or treasurer)
exports.archiveAgent = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await agentRepository.archiveAgent(req.role, id);
        res.json({ message: 'Agent archived.' });
    } catch (err) {
        sendError(res, err);
    }
};

// Restore an archived agent (admin or treasurer).
exports.restoreAgent = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await agentRepository.restoreAgent(req.role, id);
        res.json({ message: 'Agent restored.' });
    } catch (err) {
        sendError(res, err);
    }
};

exports.getPendingAgents = async (req, res) => {
    try {
        const rows = await agentRepository.getPendingAgents(req.role);
        res.json(rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

const decide = (actionFn, message) => async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });
    try {
        await actionFn(req.role, id);
        res.json({ message });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.approveAgent = decide(agentRepository.approveAgent, 'Agent approved.');
exports.rejectAgent  = decide(agentRepository.rejectAgent, 'Agent rejected.');

exports.setAgentPassword = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    const password = req.body?.password;
    if (!id) return res.status(400).json({ error: 'Invalid agent id' });
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ error: 'Password must be 8 to 72 characters.' });
    }
    try {
        const hash = await bcrypt.hash(password, 10);
        await agentRepository.setAgentPassword(req.role, id, hash);
        res.json({ message: 'Agent password set.' });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Update an agent's name, address and contact number (admin or treasurer)
exports.updateAgent = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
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
        const agent = await agentRepository.updateAgent(req.role, id, name, address || null, contact_no);
        if (!agent) return res.status(404).json({ error: 'Agent not found or archived.' });
        res.json({ message: 'Agent updated.', agent });
    } catch (err) {
        if (err.status === 409) return res.status(409).json({ error: 'That contact number is already used by another agent.' });
        res.status(err.status || 500).json({ error: err.message });
    }
};
