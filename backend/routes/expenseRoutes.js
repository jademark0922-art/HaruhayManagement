const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth.only('admin', 'treasurer'), expenseController.recordExpense);
router.get('/', requireAuth.only('admin', 'treasurer'), expenseController.getExpenses);

module.exports = router;