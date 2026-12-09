const { executeSecureQuery } = require('../config/db');

exports.getDocumentsBySale = async (role, saleId) => {
    const result = await executeSecureQuery(
        role,
        `SELECT * FROM app.documents WHERE sale_id = $1 ORDER BY id ASC`,
        [saleId]
    );
    return result.rows;
};

exports.updateDocument = async (role, documentId, status, location, notes) => {
    await executeSecureQuery(
        role,
        `CALL app.sp_update_document($1, $2, $3, $4)`,
        [documentId, status, location, notes]
    );
};
