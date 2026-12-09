const { pool } = require('../config/db');

// Raw pool (no RLS) is used for token blacklist entries
exports.blacklistToken = async (token, expiresAt) => {
    await pool.query(
        'INSERT INTO app.blacklisted_tokens (token, expires_at) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [token, expiresAt]
    );
};
