// routes/healthRoutes.js
// Public health check. It only says UP or DOWN: no error text, no database details.
const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

router.get('/', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.json({ status: 'UP', database: 'CONNECTED' });
    } catch (err) {
        console.error('[HEALTH] database check failed:', err.message);   // details stay in the server log
        res.status(503).json({ status: 'DOWN', database: 'DISCONNECTED' });
    }
});

module.exports = router;