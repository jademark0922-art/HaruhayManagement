const clientRepository = require('../repositories/clientRepository');
const { parsePositiveInt, isNonEmptyString, sendError } = require('../utils/validation');

exports.createClient = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot create clients' });
    if (!isNonEmptyString(req.body?.full_name, 100)) {
        return res.status(400).json({ error: 'full_name is required (max 100 characters).' });
    }

    const full_name = req.body.full_name.trim();
    const contact_no = typeof req.body?.contact_no === 'string' ? req.body.contact_no.trim() || null : null;
    const address = typeof req.body?.address === 'string' ? req.body.address.trim() || null : null;

    let assigned_agent_id = null;
    if (req.body.assigned_agent_id !== undefined && req.body.assigned_agent_id !== null && req.body.assigned_agent_id !== '') {
        assigned_agent_id = parsePositiveInt(req.body.assigned_agent_id);
        if (!assigned_agent_id) return res.status(400).json({ error: 'Invalid assigned_agent_id' });
    }

    try {
        const client = await clientRepository.createClient(req.role, full_name, contact_no, address, assigned_agent_id);
        res.status(201).json({ message: 'Client created!', client });
    } catch (err) {
        sendError(res, err);
    }
};

// Fetch ONLY Active Clients
exports.getClients = async (req, res) => {
    try {
        const rows = await clientRepository.getClients(req.role);
        res.json(rows);
    } catch (err) {
        sendError(res, err);
    }
};

// Fetch ONLY Archived Clients
exports.getArchivedClients = async (req, res) => {
    try {
        const rows = await clientRepository.getArchivedClients(req.role);
        res.json(rows);
    } catch (err) {
        sendError(res, err);
    }
};

// Archive a client (admin or treasurer). Blocked while the client has an active sale.
exports.archiveClient = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid client id' });
    try {
        await clientRepository.archiveClient(req.role, id);
        res.json({ message: 'Client archived.' });
    } catch (err) {
        sendError(res, err);
    }
};

// Restore an archived client (admin or treasurer).
exports.restoreClient = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid client id' });
    try {
        await clientRepository.restoreClient(req.role, id);
        res.json({ message: 'Client restored.' });
    } catch (err) {
        sendError(res, err);
    }
};

exports.updateClient = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid client id' });

    if (!isNonEmptyString(req.body?.full_name, 100)) {
        return res.status(400).json({ error: 'full_name is required (max 100 characters).' });
    }
    const full_name = req.body.full_name.trim();
    const contact_no = typeof req.body?.contact_no === 'string' ? req.body.contact_no.trim() || null : null;
    const address = typeof req.body?.address === 'string' ? req.body.address.trim() || null : null;

    // Only change the agent when the caller sent the field
    const hasAgent = Object.prototype.hasOwnProperty.call(req.body, 'assigned_agent_id');
    let agentId = null;
    if (hasAgent && req.body.assigned_agent_id !== null && req.body.assigned_agent_id !== '') {
        agentId = parsePositiveInt(req.body.assigned_agent_id);
        if (!agentId) return res.status(400).json({ error: 'Invalid assigned_agent_id' });
    }

    try {
        const client = await clientRepository.updateClient(req.role, id, full_name, contact_no, address, agentId, hasAgent);
        if (!client) return res.status(404).json({ error: 'Client not found or archived.' });
        res.json(client);
    } catch (err) {
        sendError(res, err);
    }
};

// Assign a client to an agent (or clear it with agent_id: null).
exports.assignAgent = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid client id' });
    let agent_id = null;
    if (req.body?.agent_id !== undefined && req.body.agent_id !== null && req.body.agent_id !== '') {
        agent_id = parsePositiveInt(req.body.agent_id);
        if (!agent_id) return res.status(400).json({ error: 'Invalid agent_id' });
    }
    try {
        const client = await clientRepository.assignAgent(req.role, id, agent_id);
        if (!client) return res.status(404).json({ error: 'Client not found or archived.' });
        res.json({ message: agent_id === null ? 'Agent assignment cleared.' : 'Client assigned to agent.', client });
    } catch (err) {
        sendError(res, err);
    }
};
