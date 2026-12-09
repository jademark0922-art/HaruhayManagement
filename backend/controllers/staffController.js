const staffRepository = require('../repositories/staffRepository');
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
        const staff = await staffRepository.createStaff(req.role, full_name, contact_no, position);
        res.status(201).json({ message: 'Staff member created!', staff });
    } catch (err) { sendError(res, err); }
};

// Update an existing staff member
exports.updateStaff = async (req, res) => {
    const id = parsePositiveInt(req.params?.id ?? req.body?.id);
    if (!id) {
        return res.status(400).json({ error: 'Valid staff id is required.' });
    }

    if (!isNonEmptyString(req.body?.full_name, 100)) {
        return res.status(400).json({ error: 'full_name is required (max 100 characters).' });
    }

    const full_name = req.body.full_name.trim();
    const contact_no = typeof req.body?.contact_no === 'string' ? req.body.contact_no.trim() || null : null;
    const position = typeof req.body?.position === 'string' ? req.body.position.trim() || null : null;

    try {
        const staff = await staffRepository.updateStaff(req.role, id, full_name, contact_no, position);
        if (!staff) {
            return res.status(404).json({ error: 'Staff member not found.' });
        }

        res.json({ message: 'Staff member updated!', staff });
    } catch (err) { sendError(res, err); }
};

// Active staff
exports.getStaff = async (req, res) => {
    try {
        const rows = await staffRepository.getStaff(req.role);
        res.json(rows);
    } catch (err) { sendError(res, err); }
};

// Archived staff
exports.getArchivedStaff = async (req, res) => {
    try {
        const rows = await staffRepository.getArchivedStaff(req.role);
        res.json(rows);
    } catch (err) { sendError(res, err); }
};

exports.archiveStaff = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid staff id' });
    try {
        await staffRepository.archiveStaff(req.role, id);
        res.json({ message: 'Staff member archived.' });
    } catch (err) { sendError(res, err); }
};

exports.restoreStaff = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid staff id' });
    try {
        await staffRepository.restoreStaff(req.role, id);
        res.json({ message: 'Staff member restored.' });
    } catch (err) { sendError(res, err); }
};
