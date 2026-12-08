const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth.only('admin', 'treasurer'), clientController.createClient);
router.get('/', requireAuth.only('admin', 'treasurer'), clientController.getClients);
router.get('/archived', requireAuth.only('admin', 'treasurer'), clientController.getArchivedClients);
router.put('/:id', requireAuth.only('admin', 'treasurer'), clientController.updateClient);
router.put('/:id/archive', requireAuth.only('admin', 'treasurer'), clientController.archiveClient);
router.put('/:id/assign-agent', requireAuth.only('admin', 'treasurer'), clientController.assignAgent);
router.put('/:id/restore', requireAuth.only('admin', 'treasurer'), clientController.restoreClient);

module.exports = router;