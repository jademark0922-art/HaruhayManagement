const { executeSecureQuery } = require('../config/db');

exports.recordExpense = async (role, category, amount, description, accountId) => {
    await executeSecureQuery(
        role,
        `CALL app.sp_record_expense($1, $2, $3, $4)`,
        [category, amount, description, accountId]
    );
};

exports.getExpenses = async (role) => {
    const result = await executeSecureQuery(role, `SELECT * FROM app.expenses ORDER BY created_at DESC`);
    return result.rows;
};
