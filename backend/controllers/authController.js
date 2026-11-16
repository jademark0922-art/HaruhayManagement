const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const CODES = {
    admin: 'Haruahay-Admin-Secure-Key-2026!',
    treasurer: 'Haruahay-Treasurer-Secure-Key-2026!',
    agent: 'Haruahay-Agent-Shared-Code-2026!'
};

exports.login = (req, res) => {
    const { code } = req.body;
    let role = null;
    
    if (code === CODES.admin) role = 'admin';
    else if (code === CODES.treasurer) role = 'treasurer';
    else if (code === CODES.agent) role = 'agent';

    if (!role) return res.status(401).json({ error: 'Invalid Access Code' });

    const token = jwt.sign({ role: role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, role });
};

exports.logout = async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(400).json({ error: 'No token provided' });

    try {
        const decoded = jwt.decode(token);
        const expiresAt = new Date(decoded.exp * 1000);

        await pool.query(
            'INSERT INTO app.blacklisted_tokens (token, expires_at) VALUES ($1, $2) ON CONFLICT DO NOTHING', 
            [token, expiresAt]
        );
        res.json({ message: 'Logged out successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};