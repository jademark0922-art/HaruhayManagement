const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth, salesController.createSale);
router.get('/', requireAuth, salesController.getSales);
router.get('/archived', requireAuth, salesController.getArchivedSales);
router.put('/archive', requireAuth, salesController.archiveSale);

// NEW ROUTE: Fetch specific client balance by Sale ID
router.get('/:sale_id/balance', requireAuth, salesController.getClientBalance);

module.exports = router;