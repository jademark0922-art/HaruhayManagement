const { executeSecureQuery } = require('../config/db');

const deleteArchived = (proc) => async (role, id) => {
    await executeSecureQuery(role, `CALL app.${proc}($1)`, [id]);
};

exports.deleteSale     = deleteArchived('sp_delete_archived_sale');
exports.deleteClient   = deleteArchived('sp_delete_archived_client');
exports.deleteAgent    = deleteArchived('sp_delete_archived_agent');
exports.deleteStaff    = deleteArchived('sp_delete_archived_staff');
exports.deleteProperty = deleteArchived('sp_delete_archived_property');
