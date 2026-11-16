const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth, salesController.createSale);
router.get('/', requireAuth, salesController.getSales);
router.get('/archived', requireAuth, salesController.getArchivedSales);
router.put('/archive', requireAuth, salesController.archiveSale); // <--- THIS IS THE ROUTE

module.exports = router;