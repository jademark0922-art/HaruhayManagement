const { executeSecureQuery } = require('../config/db');

exports.purgeArchive = async (req, res) => {
    if (req.role !== 'admin') {
        return res.status(403).json({ error: 'Only the Admin can permanently delete archive data.' });
    }

    try {
        // Call the procedure with no arguments
        await executeSecureQuery(
            req.role,
            `CALL app.sp_purge_archived_sales()`
        );
        res.json({ message: 'Successfully permanently deleted all archived sales.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};