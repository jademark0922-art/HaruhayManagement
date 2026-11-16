const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');
const requireAuth = require('../middleware/auth');

router.post('/', requireAuth, agentController.createAgent);
router.get('/', requireAuth, agentController.getAgents);
router.get('/archived', requireAuth, agentController.getArchivedAgents); // ADDED

module.exports = router;