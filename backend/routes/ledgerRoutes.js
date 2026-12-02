const express = require('express');
const router = express.Router();
const ledgerController = require('../controllers/ledgerController');
const requireAuth = require('../middleware/auth');

router.get('/balances', requireAuth.only('admin', 'treasurer'), ledgerController.getCashBalances);

module.exports = router;