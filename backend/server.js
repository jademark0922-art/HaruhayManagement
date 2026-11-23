require('dotenv').config({ path: require('path').join(__dirname, '.env') }); // always read backend/.env
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./config/swagger');
const { pool } = require('./config/db'); // Needed for the cleanup job

// Import Routes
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

// 5. Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));