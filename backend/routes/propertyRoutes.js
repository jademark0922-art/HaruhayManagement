const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth, propertyController.createProperty);
router.get('/', requireAuth, propertyController.getProperties);
router.get('/archived', requireAuth, propertyController.getArchivedProperties); // ADDED

module.exports = router;