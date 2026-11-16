const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth, clientController.createClient);
router.get('/', requireAuth, clientController.getClients);
router.get('/archived', requireAuth, clientController.getArchivedClients); // ADDED

module.exports = router;