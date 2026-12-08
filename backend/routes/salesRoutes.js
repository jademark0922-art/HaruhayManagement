const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth.only('admin', 'treasurer'), salesController.createSale);
// Agents can view sales scoped to their own agent profile; admin/treasurer see all active sales
router.get('/', requireAuth.only('admin', 'treasurer', 'agent'), salesController.getSales);
router.get('/archived', requireAuth.only('admin', 'treasurer'), salesController.getArchivedSales);
// Allow Admin & Treasurer to archive a sale
router.put('/:id/archive', requireAuth.only('admin', 'treasurer'), salesController.archiveSale);
router.put('/archive', requireAuth.only('admin', 'treasurer'), salesController.archiveSale);
router.put('/:id/restore', requireAuth.only('admin', 'treasurer'), salesController.restoreSale);
router.put('/restore', requireAuth.only('admin', 'treasurer'), salesController.restoreSale);
// Allow Admin & Treasurer to undo a sale
router.post('/:id/reverse', requireAuth.only('admin', 'treasurer'), salesController.reverseSale);
// Fetch specific client balance by Sale ID
router.get('/:sale_id/balance', requireAuth.only('admin', 'treasurer'), salesController.getClientBalance);
router.get('/:sale_id/schedules', requireAuth.only('admin', 'treasurer'), salesController.getSchedules);

module.exports = router;