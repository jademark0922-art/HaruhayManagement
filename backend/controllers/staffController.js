const { executeSecureQuery } = require('../config/db');

const fail = (res, err) => res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });

// Create a staff member (admin or treasurer, enforced in the routes)
exports.createStaff = async (req, res) => {
    const full_name = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
    const contact_no = req.body?.contact_no ?? null;
    const position = req.body?.position ?? null;
    if (!full_name) return res.status(400).json({ error: 'full_name is required.' });
    try {
        const result = await executeSecureQuery(
            req.role,
            `INSERT INTO app.staff (full_name, contact_no, position) VALUES ($1, $2, $3) RETURNING *`,
            [full_name, contact_no, position]
        );
        res.json({ message: 'Staff member created!', staff: result.rows[0] });
    } catch (err) { fail(res, err); }
};

// Active staff
exports.getStaff = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.staff WHERE is_archived = FALSE ORDER BY full_name`);
        res.json(result.rows);
    } catch (err) { fail(res, err); }
};

// Archived staff
exports.getArchivedStaff = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.staff WHERE is_archived = TRUE ORDER BY full_name`);
        res.json(result.rows);
    } catch (err) { fail(res, err); }
};

exports.archiveStaff = async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid staff id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_archive_staff($1)`, [id]);
        res.json({ message: 'Staff member archived.' });
    } catch (err) { fail(res, err); }
};

exports.restoreStaff = async (req, res) => {
    const id = parseInt(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid staff id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_restore_staff($1)`, [id]);
        res.json({ message: 'Staff member restored.' });
    } catch (err) { fail(res, err); }
};