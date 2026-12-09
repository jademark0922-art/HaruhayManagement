const adminRepository = require('../repositories/adminRepository');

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
        const summary = await adminRepository.purgeArchived(req.role);
        res.json({ message: 'Archived data permanently deleted.', summary });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Returns paginated records from audit.change_log (populated by fn_log_changes). Admin only.
exports.getAuditLogs = async (req, res) => {
    if (req.role !== 'admin') {
        return res.status(403).json({ error: 'Only the Admin can view audit logs.' });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const offset = (page - 1) * limit;

    try {
        const rawRows = await adminRepository.getAuditLogs(req.role, limit, offset);
        const totalCount = rawRows.length > 0 ? rawRows[0].total_count : 0;
        const rows = rawRows.map(({ total_count, ...rest }) => rest);
        res.json({ page, limit, total_count: totalCount, rows });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};
