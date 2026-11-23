const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth.only('admin', 'treasurer'), agentController.createAgent);
router.get('/', requireAuth.only('admin', 'treasurer'), agentController.getAgents);
router.get('/archived', requireAuth.only('admin', 'treasurer'), agentController.getArchivedAgents); // ADDED
router.put('/:id/archive', requireAuth.only('admin', 'treasurer'), agentController.archiveAgent);

module.exports = router;