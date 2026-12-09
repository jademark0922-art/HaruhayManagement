const { executeSecureQuery } = require('../config/db');

exports.signupAgent = async (name, address, contactNo, passwordHash) => {
    await executeSecureQuery(
        'anonymous',
        `CALL app.sp_agent_signup($1, $2, $3, $4)`,
        [name, address, contactNo, passwordHash]
    );
};

exports.findAgentForLogin = async (contactNo) => {
    const result = await executeSecureQuery(
        'anonymous',
        `SELECT * FROM app.fn_agent_for_login($1)`,
        [contactNo]
    );
    return result.rows[0];
};
