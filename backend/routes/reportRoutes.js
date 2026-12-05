const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const requireAuth = require('../middleware/auth');

// Both Admin and Treasurer can view reports
router.get('/monthly-sales', requireAuth.only('admin', 'treasurer'), reportController.getMonthlySales);
router.get('/agent-commissions', requireAuth.only('admin', 'treasurer'), reportController.getAgentCommissions);
router.get('/summary', requireAuth.only('admin', 'treasurer'), reportController.getSummary);
router.get('/sales', requireAuth.only('admin', 'treasurer'), reportController.getSalesReport);
router.get('/collections', requireAuth.only('admin', 'treasurer'), reportController.getCollectionsReport);
router.get('/expenses', requireAuth.only('admin', 'treasurer'), reportController.getExpensesReport);
router.get('/inventory', requireAuth.only('admin', 'treasurer'), reportController.getInventoryReport);

module.exports = router;