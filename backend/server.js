require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express'); // NEW
const swaggerDocument = require('./config/swagger'); // NEW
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

// 1. Security and Parsing Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// 2. Swagger API Documentation Route
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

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