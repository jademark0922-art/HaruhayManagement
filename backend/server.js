require('dotenv').config({ path: require('path').join(__dirname, '.env') }); // always read backend/.env

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 30) {
    throw new Error('Missing or too short JWT');
}


const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan'); // NEW: Request Logging
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./config/swagger');
const { pool } = require('./config/db'); 

// Import Routes
const agentAuthRoutes = require('./routes/agentAuthRoutes');
const authRoutes = require('./routes/authRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const salesRoutes = require('./routes/salesRoutes');
const clientRoutes = require('./routes/clientRoutes');
const agentRoutes = require('./routes/agentRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const ledgerRoutes = require('./routes/ledgerRoutes');
const documentRoutes = require('./routes/documentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const reportRoutes = require('./routes/reportRoutes');
const healthRoutes = require('./routes/healthRoutes');
const staffRoutes = require('./routes/staffRoutes');
const deleteRoutes = require('./routes/deleteRoutes');

const app = express();

// If the API runs behind a host/proxy (Render, Railway, ...), set TRUST_PROXY=1 in .env
// so the rate limits see each visitor's real IP instead of the proxy's IP.
const proxyHops = parseInt(process.env.TRUST_PROXY, 10);
if (Number.isInteger(proxyHops) && proxyHops > 0) app.set('trust proxy', proxyHops);

// 1. Security and Parsing Middleware
app.use(helmet());

// Only your own frontend(s) may call the API from a browser. FRONTEND_ORIGIN can hold several, comma separated.
const allowedOrigins = (process.env.FRONTEND_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));

app.use(express.json({ limit: '100kb' }));

// Express 5 leaves req.body empty when no body is sent; make it an empty object
app.use((req, res, next) => { if (req.body === undefined) req.body = {}; next(); });

// NEW: Morgan Logger (Logs every HTTP request to the terminal)
app.use(morgan('dev'));

// General limit for the whole API (login has its own, stricter limit)
app.use('/api', rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down.' }
}));

// 2. Swagger API Documentation Route (hidden in production unless ENABLE_DOCS=true)
if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_DOCS === 'true') {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

// 3. Mount Application Routes
app.use('/api/health', healthRoutes); //Health Check Mounted!
app.use('/api/agent-auth', agentAuthRoutes);
app.use('/api', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api', deleteRoutes);

// 4. AUTOMATIC TOKEN CLEANUP JOB (Runs every hour)
setInterval(async () => {
    try {
        const result = await pool.query('DELETE FROM app.blacklisted_tokens WHERE expires_at < NOW()');
        if (result.rowCount > 0) {
            console.log(`[CLEANUP] Deleted ${result.rowCount} expired tokens.`);
        }
    } catch (err) {
        console.error('Cleanup job failed:', err.message);
    }
}, 60 * 60 * 1000);

// RESERVATION EXPIRY JOB (Runs every 5 minutes)
setInterval(async () => {
    try { await pool.query('CALL app.sp_expire_reservations()'); }
    catch (err) { console.error('Reservation expiry job failed:', err.message); }
}, 5 * 60 * 1000);

// ====================================================================
// NEW: 5. 404 CATCH-ALL & GLOBAL ERROR HANDLER
// ====================================================================

// Catch-All for invalid URLs (Must be placed after all your routes!)
app.use((req, res, next) => {
    res.status(404).json({ error: 'API Endpoint Not Found. Please check the URL.' });
});

// Global Error Handler (Must be the last piece of middleware)
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON in the request body.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.' });
    console.error('Server Error:', err.stack);
    res.status(500).json({ error: 'Something went wrong on the server. Please try again later.' });
});

// 6. Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));