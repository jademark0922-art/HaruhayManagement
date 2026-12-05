const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

// Access codes live in .env (never in the source code)
const CODES = {
    admin: process.env.ADMIN_CODE,
    treasurer: process.env.TREASURER_CODE
};
for (const [role, code] of Object.entries(CODES)) {
    if (!code || code.length < 12) {
        throw new Error(`Missing or too short access code for "${role}". Set ${role.toUpperCase()}_CODE in .env (at least 12 characters).`);
    }
}
if (CODES.admin === CODES.treasurer) {
    throw new Error('ADMIN_CODE and TREASURER_CODE must be different.');
}

// Compare hashes in constant time so the response time never hints how close a guess was
const digest = (s) => crypto.createHash('sha256').update(String(s)).digest();
const matches = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));

exports.login = (req, res) => {
    const code = req.body?.code;
    if (typeof code !== 'string' || code.length === 0 || code.length > 200) {
        return res.status(401).json({ error: 'Invalid Access Code' });
    }

    let role = null;
    for (const [r, secret] of Object.entries(CODES)) {   // checks all three, no early exit
        if (matches(code, secret)) role = r;
    }
    if (!role) return res.status(401).json({ error: 'Invalid Access Code' });

    const token = jwt.sign({ role }, process.env.JWT_SECRET, { expiresIn: '8h', algorithm: 'HS256' });
    res.json({ token, role });
};

exports.logout = async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(400).json({ error: 'No token provided' });

    try {
        const decoded = jwt.decode(token);
        if (!decoded || !decoded.exp) {
            return res.status(400).json({ error: 'Invalid token payload' });
        }
        const expiresAt = new Date(decoded.exp * 1000);

        await pool.query(
            'INSERT INTO app.blacklisted_tokens (token, expires_at) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [token, expiresAt]
        );
        res.json({ message: 'Logged out successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Logout failed' });
    }
};