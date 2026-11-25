const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const requireAuth = require('../middleware/auth');

// Everyone logged in can list properties (agents only receive limited fields, see controller)
router.get('/', requireAuth, propertyController.getProperties);

// Admin and treasurer only
router.post('/', requireAuth.only('admin', 'treasurer'), propertyController.createProperty);
router.get('/archived', requireAuth.only('admin', 'treasurer'), propertyController.getArchivedProperties);
router.post('/:id/photos', requireAuth.only('admin', 'treasurer'), propertyController.addPhoto);
router.put('/:id/status', requireAuth.only('admin', 'treasurer'), propertyController.setStatus);
router.put('/:id/archive', requireAuth.only('admin', 'treasurer'), propertyController.archiveProperty);
router.put('/:id/restore', requireAuth.only('admin', 'treasurer'), propertyController.restoreProperty);

module.exports = router;