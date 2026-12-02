const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { executeSecureQuery } = require('../config/db');

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);   // keeps login timing the same for unknown numbers
const digits = (s) => String(s).replace(/\D/g, '');
const str = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

exports.signup = async (req, res) => {
    const { name, address, contact_no, password } = req.body || {};
    if (!str(name, 100) || name.trim().length < 2) return res.status(400).json({ error: 'Enter your full name.' });
    if (!str(address, 200)) return res.status(400).json({ error: 'Enter your address.' });
    if (!str(contact_no, 30) || digits(contact_no).length < 7 || digits(contact_no).length > 15) {
        return res.status(400).json({ error: 'Enter a valid contact number.' });
    }
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ error: 'Password must be 8 to 72 characters.' });
    }
    try {
        const hash = await bcrypt.hash(password, 10);
        await executeSecureQuery('anonymous', `CALL app.sp_agent_signup($1, $2, $3, $4)`,
            [name.trim(), address.trim(), contact_no.trim(), hash]);
        res.status(201).json({ message: 'Sign up received. Please wait for the admin to approve your account.' });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.login = async (req, res) => {
    const { contact_no, password } = req.body || {};
    const bad = () => res.status(401).json({ error: 'Invalid contact number or password.' });
    if (!str(contact_no, 30) || typeof password !== 'string' || password.length === 0 || password.length > 200) return bad();

    try {
        const r = await executeSecureQuery('anonymous', `SELECT * FROM app.fn_agent_for_login($1)`, [contact_no]);
        const agent = r.rows[0];
        const ok = await bcrypt.compare(password, agent?.password_hash || DUMMY_HASH);
        if (!agent || !agent.password_hash || !ok) return bad();

        // Status is only revealed after the password is correct
        if (agent.status === 'pending') return res.status(403).json({ error: 'Your account is waiting for admin approval.' });
        if (agent.status === 'rejected') return res.status(403).json({ error: 'Your sign up was not approved. Please contact the admin.' });

        const token = jwt.sign({ role: 'agent', agent_id: Number(agent.id) }, process.env.JWT_SECRET,
            { expiresIn: '8h', algorithm: 'HS256' });
        res.json({ token, role: 'agent', name: agent.name });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};