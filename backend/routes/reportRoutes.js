const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const requireAuth = require('../middleware/auth');

// Both Admin and Treasurer can view reports
router.get('/monthly-sales', requireAuth.only('admin', 'treasurer'), reportController.getMonthlySales);
router.get('/agent-commissions', requireAuth.only('admin', 'treasurer'), reportController.getAgentCommissions);
router.get('/summary', requireAuth.only('admin', 'treasurer'), reportController.getSummary);

module.exports = router;