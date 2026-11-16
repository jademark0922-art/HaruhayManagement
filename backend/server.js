require('dotenv').config();
const express = require('express');
const cors = require('cors');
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
const adminRoutes = require('./routes/adminRoutes'); // Added this

const app = express();
app.use(cors());
app.use(express.json());

// Mount Routes
app.use('/api', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/clients', clientRoutes); 
app.use('/api/agents', agentRoutes);   
app.use('/api/payments', paymentRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin', adminRoutes); // Added this

// AUTOMATIC TOKEN CLEANUP JOB (Runs every hour)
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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));