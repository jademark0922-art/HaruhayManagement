const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth.only('admin', 'treasurer'), paymentController.recordPayment);
router.get('/', requireAuth.only('admin', 'treasurer'), paymentController.getPayments);
router.post('/reverse', requireAuth.only('admin', 'treasurer'), paymentController.reversePayment); // <-- NEW ROUTE

module.exports = router;