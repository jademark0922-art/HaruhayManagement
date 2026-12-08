const { executeSecureQuery } = require('../config/db');

// Get all documents for a specific sale
exports.getDocumentsBySale = async (req, res) => {
    const sale_id = parseInt(req.params.sale_id);
    if (!Number.isInteger(sale_id)) return res.status(400).json({ error: 'Invalid sale id' });
    try {
        const result = await executeSecureQuery(
            req.role,
            `SELECT * FROM app.documents WHERE sale_id = $1 ORDER BY id ASC`,
            [sale_id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Update a document's status
exports.updateDocument = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot update documents' });
    const document_id = parseInt(req.body?.document_id);
    if (!Number.isInteger(document_id)) return res.status(400).json({ error: 'Invalid document_id' });
    const { status, location, notes } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_update_document($1, $2, $3, $4)`,
            [document_id, status ?? null, location ?? null, notes ?? null]
        );
        res.json({ message: 'Document updated successfully!' });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};