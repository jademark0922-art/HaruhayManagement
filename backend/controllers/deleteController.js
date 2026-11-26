const { executeSecureQuery } = require('../config/db');

// Permanently deletes ONE archived record. Admin only (enforced in the routes and in the database).
// proc  = the stored procedure to call, label = the name used in messages.
const makeDelete = (proc, label) => async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: `Invalid ${label} id` });
    try {
        await executeSecureQuery(req.role, `CALL app.${proc}($1)`, [id]);
        res.json({ message: `${label} permanently deleted.` });
    } catch (err) {
        const status = err.code === 'P0001' ? (/not found/i.test(err.message) ? 404 : 400) : 500;
        res.status(status).json({ error: err.message });
    }
};

exports.deleteSale     = makeDelete('sp_delete_archived_sale', 'Sale');
exports.deleteClient   = makeDelete('sp_delete_archived_client', 'Client');
exports.deleteAgent    = makeDelete('sp_delete_archived_agent', 'Agent');
exports.deleteStaff    = makeDelete('sp_delete_archived_staff', 'Staff member');
exports.deleteProperty = makeDelete('sp_delete_archived_property', 'Property');