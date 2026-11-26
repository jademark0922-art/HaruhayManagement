const express = require('express');
const router = express.Router();
const deleteController = require('../controllers/deleteController');
const requireAuth = require('../middleware/auth');

// Permanent delete of ONE archived record. Admin only.
router.delete('/sales/:id', requireAuth.only('admin'), deleteController.deleteSale);
router.delete('/clients/:id', requireAuth.only('admin'), deleteController.deleteClient);
router.delete('/agents/:id', requireAuth.only('admin'), deleteController.deleteAgent);
router.delete('/staff/:id', requireAuth.only('admin'), deleteController.deleteStaff);
router.delete('/properties/:id', requireAuth.only('admin'), deleteController.deleteProperty);

module.exports = router;