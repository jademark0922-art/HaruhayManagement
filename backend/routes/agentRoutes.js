const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');
const requireAuth = require('../middleware/auth');

router.get('/me', requireAuth, agentController.getMyAgentDashboard);
router.get('/', requireAuth.only('admin', 'treasurer'), agentController.getAgents);
router.put('/:id', requireAuth.only('admin', 'treasurer'), agentController.updateAgent);
router.get('/archived', requireAuth.only('admin', 'treasurer'), agentController.getArchivedAgents);
router.put('/:id/archive', requireAuth.only('admin', 'treasurer'), agentController.archiveAgent);
router.put('/:id/restore', requireAuth.only('admin', 'treasurer'), agentController.restoreAgent);
router.get('/pending', requireAuth.only('admin'), agentController.getPendingAgents);
router.put('/:id/approve', requireAuth.only('admin'), agentController.approveAgent);
router.put('/:id/reject', requireAuth.only('admin'), agentController.rejectAgent);
router.put('/:id/password', requireAuth.only('admin'), agentController.setAgentPassword);

module.exports = router;