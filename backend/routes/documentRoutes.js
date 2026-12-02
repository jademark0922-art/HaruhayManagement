const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const requireAuth = require('../middleware/auth');

// GET /api/documents/sale/:sale_id
router.get('/sale/:sale_id', requireAuth.only('admin', 'treasurer'), documentController.getDocumentsBySale);

// PUT /api/documents/update
router.put('/update', requireAuth.only('admin', 'treasurer'), documentController.updateDocument);

module.exports = router;