const { executeSecureQuery } = require('../config/db');

exports.createAgent = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot create agents' });
    const { name, contact_no, address } = req.body;

    try {
        const result = await executeSecureQuery(
            req.role,
            `INSERT INTO app.agents (name, contact_no, address) VALUES ($1, $2, $3) RETURNING *`,
            [name, contact_no, address]
        );
        res.json({ message: 'Agent created!', agent: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Fetch ONLY Active Agents
exports.getAgents = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.agents WHERE is_archived = FALSE`);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Fetch ONLY Archived Agents
exports.getArchivedAgents = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.agents WHERE is_archived = TRUE`);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};