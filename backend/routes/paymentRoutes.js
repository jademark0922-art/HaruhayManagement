const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth, paymentController.recordPayment);
router.get('/', requireAuth, paymentController.getPayments);

module.exports = router;