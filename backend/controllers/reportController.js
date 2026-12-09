const reportRepository = require('../repositories/reportRepository');

const parseDateParam = (val) => {
    if (!val || typeof val !== 'string') return null;
    const trimmed = val.trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
};

// Fetch data from v_monthly_sales_report
exports.getMonthlySales = async (req, res) => {
    try {
        const rows = await reportRepository.getMonthlySales(req.role);
        res.json(rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Fetch data from v_agent_commissions
exports.getAgentCommissions = async (req, res) => {
    try {
        const rows = await reportRepository.getAgentCommissions(req.role);
        res.json(rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.getSummary = async (req, res) => {
    try {
        const summary = await reportRepository.getSummary(req.role);
        res.json(summary);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Sales report (supports optional ?from=YYYY-MM-DD&to=YYYY-MM-DD)
exports.getSalesReport = async (req, res) => {
    try {
        const fromDate = parseDateParam(req.query.from || req.query.start_date);
        const toDate = parseDateParam(req.query.to || req.query.end_date);
        const rows = await reportRepository.getSalesReport(req.role, fromDate, toDate);
        const totalRevenue = rows.reduce((sum, r) => sum + Number(r.sale_price || 0), 0);
        const totalCommission = rows.reduce((sum, r) => sum + Number(r.commission_amount || 0), 0);

        res.json({
            rows,
            summary: {
                total_sales: rows.length,
                total_revenue: totalRevenue,
                total_commission: totalCommission
            }
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Collections / payments report (supports optional ?from=YYYY-MM-DD&to=YYYY-MM-DD)
exports.getCollectionsReport = async (req, res) => {
    try {
        const fromDate = parseDateParam(req.query.from || req.query.start_date);
        const toDate = parseDateParam(req.query.to || req.query.end_date);
        const rows = await reportRepository.getCollectionsReport(req.role, fromDate, toDate);
        const totalCollected = rows
            .filter((r) => String(r.status || '').toLowerCase() !== 'reversed')
            .reduce((sum, r) => sum + Number(r.amount || 0), 0);

        res.json({
            rows,
            summary: {
                total_payments: rows.length,
                total_collected: totalCollected
            }
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Expenses report (supports optional ?from=YYYY-MM-DD&to=YYYY-MM-DD)
exports.getExpensesReport = async (req, res) => {
    try {
        const fromDate = parseDateParam(req.query.from || req.query.start_date);
        const toDate = parseDateParam(req.query.to || req.query.end_date);
        const rows = await reportRepository.getExpensesReport(req.role, fromDate, toDate);
        const totalExpenses = rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);

        res.json({
            rows,
            summary: {
                total_records: rows.length,
                total_expenses: totalExpenses
            }
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Property inventory report
exports.getInventoryReport = async (req, res) => {
    try {
        const rows = await reportRepository.getInventoryReport(req.role);
        const availableCount = rows.filter((r) => String(r.status || '').toLowerCase() === 'available').length;
        const reservedCount = rows.filter((r) => String(r.status || '').toLowerCase() === 'reserved').length;
        const soldCount = rows.filter((r) => String(r.status || '').toLowerCase() === 'sold').length;
        const totalValue = rows.reduce((sum, r) => sum + Number(r.asking_price || 0), 0);

        res.json({
            rows,
            summary: {
                total_properties: rows.length,
                available: availableCount,
                reserved: reservedCount,
                sold: soldCount,
                total_inventory_value: totalValue
            }
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};
