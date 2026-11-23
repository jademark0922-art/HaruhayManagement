const jwt = require('jsonwebtoken');
const { checkIfTokenBlacklisted } = require('../config/db');

function build(allowedRoles) {
    return async function requireAuth(req, res, next) {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: 'No token provided' });

        let decoded;
        try {
            // 1. Is the token mathematically valid? (HS256 only)
            decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
            // 2. Is the token blacklisted?
            if (await checkIfTokenBlacklisted(token)) {
                return res.status(401).json({ error: 'Token has been logged out. Please log in again.' });
            }
        } catch (err) {
            return res.status(401).json({ error: 'Invalid or expired token' });
        }

        // 3. Is this role allowed on this route?
        if (allowedRoles && !allowedRoles.includes(decoded.role)) {
            return res.status(403).json({ error: 'You do not have permission to access this.' });
        }

        req.role = decoded.role;
        next();
    };
}

module.exports = build();                                  // any logged-in role
module.exports.only = (...roles) => build(roles);          // specific roles only