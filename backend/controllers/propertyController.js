const { executeSecureQuery } = require('../config/db');

exports.createProperty = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot create properties' });
    const { title_no, location, area_sqm, asking_price } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_create_property($1, $2, $3, $4)`,
            [title_no, location, area_sqm, asking_price]
        );
        res.json({ message: 'Property created successfully!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Fetch ONLY Active Properties
exports.getProperties = async (req, res) => {
    try {
        // 1. Read search, page, and limit from the URL
        const search = req.query.search || ''; 
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        // 2. Query the database with BOTH search filtering and pagination
        const query = `
            SELECT * FROM app.properties 
            WHERE is_archived = FALSE 
            AND location ILIKE $1
            LIMIT $2 OFFSET $3
        `;
        
        const result = await executeSecureQuery(
            req.role, 
            query, 
            [`%${search}%`, limit, offset]
        );
        
        // 3. Return the paginated results
        res.json({
            page: page,
            limit: limit,
            search: search,
            total_returned: result.rowCount,
            results: result.rows
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Fetch ONLY Archived Properties
exports.getArchivedProperties = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.properties WHERE is_archived = TRUE`);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};