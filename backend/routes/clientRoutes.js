const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth.only('admin', 'treasurer'), clientController.createClient);
router.get('/', requireAuth.only('admin', 'treasurer'), clientController.getClients);
router.get('/archived', requireAuth.only('admin', 'treasurer'), clientController.getArchivedClients); // ADDED
router.put('/:id/archive', requireAuth.only('admin', 'treasurer'), clientController.archiveClient);

module.exports = router;