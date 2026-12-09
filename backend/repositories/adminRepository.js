const { executeSecureQuery } = require('../config/db');

exports.purgeArchived = async (role) => {
    const result = await executeSecureQuery(role, `SELECT app.fn_purge_archived() AS summary`);
    return result.rows[0].summary;
};

exports.getAuditLogs = async (role, limit, offset) => {
    const result = await executeSecureQuery(
        role,
        `SELECT *, COUNT(*) OVER()::int AS total_count FROM audit.change_log ORDER BY 1 DESC LIMIT $1 OFFSET $2`,
        [limit, offset]
    );
    return result.rows;
};
