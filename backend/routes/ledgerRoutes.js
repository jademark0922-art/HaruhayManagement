const express = require('express');
const router = express.Router();
const ledgerController = require('../controllers/ledgerController');
const requireAuth = require('../middleware/auth');

router.get('/balances', requireAuth.only('admin', 'treasurer'), ledgerController.getCashBalances);
router.get('/accounts', requireAuth.only('admin', 'treasurer'), ledgerController.getAccounts);

module.exports = router;