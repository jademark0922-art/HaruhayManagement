const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const ctrl = require('../controllers/agentAuthController');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, max: 5, skipSuccessfulRequests: true,
    message: { error: 'Too many login attempts. Please try again after 15 minutes.' },
    standardHeaders: true, legacyHeaders: false
});
const signupLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, max: 5,
    message: { error: 'Too many sign up attempts. Please try again later.' },
    standardHeaders: true, legacyHeaders: false
});

router.post('/signup', signupLimiter, ctrl.signup);
router.post('/login', loginLimiter, ctrl.login);

module.exports = router;