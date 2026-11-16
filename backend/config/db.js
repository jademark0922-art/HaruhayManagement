const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function executeSecureQuery(role, queryText, queryParams = []) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_role', $1, true)`, [role]);
    const result = await client.query(queryText, queryParams);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// We use the raw pool (no RLS) for checking tokens
async function checkIfTokenBlacklisted(token) {
    const result = await pool.query('SELECT 1 FROM app.blacklisted_tokens WHERE token = $1', [token]);
    return result.rowCount > 0;
}

module.exports = { executeSecureQuery, pool, checkIfTokenBlacklisted };