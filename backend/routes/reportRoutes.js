const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const requireAuth = require('../middleware/auth');

// Both Admin and Treasurer can view reports
router.get('/monthly-sales', requireAuth, reportController.getMonthlySales);
router.get('/agent-commissions', requireAuth, reportController.getAgentCommissions);

module.exports = router;