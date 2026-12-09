const { executeSecureQuery } = require('../config/db');

exports.recordPayment = async (role, saleId, scheduleId, amount, accountId) => {
    await executeSecureQuery(
        role,
        `CALL app.sp_record_payment($1, $2, $3, $4)`,
        [saleId, scheduleId, amount, accountId]
    );
};

exports.getPayments = async (role) => {
    const result = await executeSecureQuery(role, `SELECT * FROM app.payments ORDER BY created_at DESC`);
    return result.rows;
};

exports.reversePayment = async (role, paymentId, reason) => {
    await executeSecureQuery(
        role,
        `CALL app.sp_reverse_payment($1, $2)`,
        [paymentId, reason]
    );
};
