const { executeSecureQuery } = require('../config/db');

// Permanently deletes ARCHIVED data (sales, properties, clients, agents). Admin only.
exports.purgeArchive = async (req, res) => {
    if (req.role !== 'admin') {
        return res.status(403).json({ error: 'Only the Admin can permanently delete archive data.' });
    }
    // Safety catch: the caller must say clearly that they mean it
    if (req.body?.confirm !== 'DELETE') {
        return res.status(400).json({ error: 'To confirm, send {"confirm": "DELETE"}.' });
    }

    try {
        const result = await executeSecureQuery(req.role, `SELECT app.fn_purge_archived() AS summary`);
        res.json({ message: 'Archived data permanently deleted.', summary: result.rows[0].summary });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Returns all records from audit.change_log (populated by fn_log_changes). Admin only.
exports.getAuditLogs = async (req, res) => {
    if (req.role !== 'admin') {
        return res.status(403).json({ error: 'Only the Admin can view audit logs.' });
    }

    try {
        const result = await executeSecureQuery(
            req.role,
            `SELECT * FROM audit.change_log ORDER BY 1 DESC`
        );
        res.json({ rows: result.rows });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};