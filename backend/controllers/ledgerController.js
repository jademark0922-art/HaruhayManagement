const ledgerRepository = require('../repositories/ledgerRepository');

// View the total cash balance for each account (Cash on Hand vs Cash in Bank)
exports.getCashBalances = async (req, res) => {
    try {
        const rows = await ledgerRepository.getCashBalances(req.role);
        res.json(rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.getAccounts = async (req, res) => {
    try {
        const rows = await ledgerRepository.getAccounts(req.role);
        res.json(rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};
