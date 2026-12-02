const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const rateLimit = require('express-rate-limit'); // Import the package
const requireAuth = require('../middleware/auth');

// Create the rate limiter: Max 5 attempts per 15 minutes per IP
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 FAILED attempts per windowMs
    skipSuccessfulRequests: true,
    message: { error: 'Too many login attempts from this IP. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Apply the limiter specifically to the login route
router.post('/login', loginLimiter, authController.login);

router.post('/logout', requireAuth, authController.logout);

module.exports = router;