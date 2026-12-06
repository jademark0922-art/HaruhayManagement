const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const requireAuth = require('../middleware/auth');

// Admin and treasurer only
router.post('/', requireAuth.only('admin', 'treasurer'), staffController.createStaff);
router.get('/', requireAuth.only('admin', 'treasurer'), staffController.getStaff);
router.put('/', requireAuth.only('admin', 'treasurer'), staffController.updateStaff);
router.put('/:id', requireAuth.only('admin', 'treasurer'), staffController.updateStaff);
router.get('/archived', requireAuth.only('admin', 'treasurer'), staffController.getArchivedStaff);
router.put('/:id/archive', requireAuth.only('admin', 'treasurer'), staffController.archiveStaff);
router.put('/:id/restore', requireAuth.only('admin', 'treasurer'), staffController.restoreStaff);

module.exports = router;