const deleteRepository = require('../repositories/deleteRepository');
const { parsePositiveInt, sendError } = require('../utils/validation');

// Permanently deletes ONE archived record. Admin only (enforced in the routes and in the database).
const makeDelete = (removeFn, label) => async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: `Invalid ${label} id` });
    try {
        await removeFn(req.role, id);
        res.json({ message: `${label} permanently deleted.` });
    } catch (err) {
        if (err.code === 'P0001' && /not found/i.test(err.message)) {
            return res.status(404).json({ error: err.message });
        }
        sendError(res, err);
    }
};

exports.deleteSale     = makeDelete(deleteRepository.deleteSale, 'Sale');
exports.deleteClient   = makeDelete(deleteRepository.deleteClient, 'Client');
exports.deleteAgent    = makeDelete(deleteRepository.deleteAgent, 'Agent');
exports.deleteStaff    = makeDelete(deleteRepository.deleteStaff, 'Staff member');
exports.deleteProperty = makeDelete(deleteRepository.deleteProperty, 'Property');
