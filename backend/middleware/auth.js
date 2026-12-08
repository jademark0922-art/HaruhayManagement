const jwt = require('jsonwebtoken');
const { checkIfTokenBlacklisted, isAgentActive } = require('../config/db');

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
            console.error('[AUTH]', err.name, err.message);
            if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(err.name)) {
                return res.status(401).json({ error: 'Invalid or expired token' });
            }
            return res.status(503).json({ error: 'Service temporarily unavailable. Please try again.' });
        }

        // 3. Is this role allowed on this route?
        if (allowedRoles && !allowedRoles.includes(decoded.role)) {
            return res.status(403).json({ error: 'You do not have permission to access this.' });
        }

        // 4. Agents must still be approved
        if (decoded.role === 'agent') {
            try {
                if (!(await isAgentActive(Number(decoded.agent_id)))) {
                    return res.status(401).json({ error: 'Your account is not active. Please log in again.' });
                }
            } catch (err) {
                console.error('[AUTH agent check]', err.message);
                return res.status(503).json({ error: 'Service temporarily unavailable.' });
            }
            req.agentId = decoded.agent_id;
        }

        req.role = decoded.role;
        next();
    };
}

module.exports = build();                                  // any logged-in role
module.exports.only = (...roles) => build(roles);          // specific roles only