const { executeSecureQuery } = require('../config/db');

exports.createStaff = async (role, fullName, contactNo, position) => {
    const result = await executeSecureQuery(
        role,
        `INSERT INTO app.staff (full_name, contact_no, position) VALUES ($1, $2, $3) RETURNING *`,
        [fullName, contactNo, position]
    );
    return result.rows[0];
};

exports.updateStaff = async (role, id, fullName, contactNo, position) => {
    const result = await executeSecureQuery(
        role,
        `UPDATE app.staff
         SET full_name = $1, contact_no = $2, position = $3
         WHERE id = $4
         RETURNING *`,
        [fullName, contactNo, position, id]
    );
    return result.rows[0] || null;
};

exports.getStaff = async (role) => {
    const result = await executeSecureQuery(role, `SELECT * FROM app.staff WHERE is_archived = FALSE ORDER BY full_name`);
    return result.rows;
};

exports.getArchivedStaff = async (role) => {
    const result = await executeSecureQuery(role, `SELECT * FROM app.staff WHERE is_archived = TRUE ORDER BY full_name`);
    return result.rows;
};

exports.archiveStaff = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_archive_staff($1)`, [id]);
};

exports.restoreStaff = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_restore_staff($1)`, [id]);
};
