const { executeSecureQuery } = require('../config/db');

exports.createClient = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot create clients' });
    const { full_name, contact_no, address } = req.body;

    try {
        const result = await executeSecureQuery(
            req.role,
            `INSERT INTO app.clients (full_name, contact_no, address) VALUES ($1, $2, $3) RETURNING *`,
            [full_name, contact_no, address]
        );
        res.json({ message: 'Client created!', client: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Fetch ONLY Active Clients
exports.getClients = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.clients WHERE is_archived = FALSE`);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Fetch ONLY Archived Clients
exports.getArchivedClients = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.clients WHERE is_archived = TRUE`);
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

