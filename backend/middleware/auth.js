const jwt = require('jsonwebtoken');
const { checkIfTokenBlacklisted } = require('../config/db');

module.exports = async function requireAuth(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token provided' });

    try {
        // 1. Is the token mathematically valid?
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 2. Is the token blacklisted?
        const isBlacklisted = await checkIfTokenBlacklisted(token);
        if (isBlacklisted) {
            return res.status(401).json({ error: 'Token has been logged out. Please log in again.' });
        }

        req.role = decoded.role;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
};