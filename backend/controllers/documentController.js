const { executeSecureQuery } = require('../config/db');

// Get all documents for a specific sale
exports.getDocumentsBySale = async (req, res) => {
    try {
        const { sale_id } = req.params;
        const result = await executeSecureQuery(
            req.role,
            `SELECT * FROM app.documents WHERE sale_id = $1 ORDER BY id ASC`,
            [sale_id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Update a document's status
exports.updateDocument = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot update documents' });
    const { document_id, status, location, notes } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_update_document($1, $2, $3, $4)`,
            [document_id, status, location, notes]
        );
        res.json({ message: 'Document updated successfully!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};