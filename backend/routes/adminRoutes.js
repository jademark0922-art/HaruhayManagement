const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const requireAuth = require('../middleware/auth');

// The route to trigger the purge
router.post('/purge-archive', requireAuth.only('admin'), adminController.purgeArchive);

module.exports = router;