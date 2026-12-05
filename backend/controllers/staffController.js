const { executeSecureQuery } = require('../config/db');
const { parsePositiveInt, isNonEmptyString, sendError } = require('../utils/validation');

// Create a staff member (admin or treasurer, enforced in the routes)
exports.createStaff = async (req, res) => {
    if (!isNonEmptyString(req.body?.full_name, 100)) {
        return res.status(400).json({ error: 'full_name is required (max 100 characters).' });
    }
    const full_name = req.body.full_name.trim();
    const contact_no = typeof req.body?.contact_no === 'string' ? req.body.contact_no.trim() || null : null;
    const position = typeof req.body?.position === 'string' ? req.body.position.trim() || null : null;

    try {
        const result = await executeSecureQuery(
            req.role,
            `INSERT INTO app.staff (full_name, contact_no, position) VALUES ($1, $2, $3) RETURNING *`,
            [full_name, contact_no, position]
        );
        res.status(201).json({ message: 'Staff member created!', staff: result.rows[0] });
    } catch (err) { sendError(res, err); }
};

// Active staff
exports.getStaff = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.staff WHERE is_archived = FALSE ORDER BY full_name`);
        res.json(result.rows);
    } catch (err) { sendError(res, err); }
};

// Archived staff
exports.getArchivedStaff = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.staff WHERE is_archived = TRUE ORDER BY full_name`);
        res.json(result.rows);
    } catch (err) { sendError(res, err); }
};

exports.archiveStaff = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid staff id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_archive_staff($1)`, [id]);
        res.json({ message: 'Staff member archived.' });
    } catch (err) { sendError(res, err); }
};

exports.restoreStaff = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid staff id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_restore_staff($1)`, [id]);
        res.json({ message: 'Staff member restored.' });
    } catch (err) { sendError(res, err); }
};