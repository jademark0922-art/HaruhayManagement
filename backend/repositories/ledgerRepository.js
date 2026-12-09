const { executeSecureQuery } = require('../config/db');

exports.getCashBalances = async (role) => {
    // The balance of each account comes from a PostgreSQL function.
    const query = `
        SELECT
            a.id,
            a.account_name,
            app.fn_get_account_balance(a.id) AS current_balance
        FROM app.cash_accounts a
        ORDER BY a.id
    `;
    const result = await executeSecureQuery(role, query);
    return result.rows;
};

exports.getAccounts = async (role) => {
    const result = await executeSecureQuery(role, `SELECT id, account_name FROM app.cash_accounts ORDER BY id`);
    return result.rows;
};
