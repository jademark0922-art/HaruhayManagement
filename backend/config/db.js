const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

// SSL settings for the database connection:
//   DB_SSL=false           -> no SSL (LOCAL test database only)
//   DB_SSL_CA_PATH=<file>  -> SSL with full certificate checking (recommended for Supabase).
//                             Put the Supabase CA certificate file in backend/certs/ and
//                             set DB_SSL_CA_PATH=certs/yourfile.crt
//   (neither)              -> SSL on, certificate NOT checked (works, but weaker)
function buildSsl() {
  if (process.env.DB_SSL === 'false') return false;
  if (process.env.DB_SSL_CA_PATH) {
    const caFile = path.resolve(__dirname, '..', process.env.DB_SSL_CA_PATH);
    return { ca: fs.readFileSync(caFile, 'utf8'), rejectUnauthorized: true };
  }
  return { rejectUnauthorized: false };
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: buildSsl()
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
    if (error.code === 'P0001') throw error;   // our own RAISE EXCEPTION messages are safe to show
    console.error('[DB ERROR]', error.code, error.message);
    const friendly = { '23505': 'Record already exists.', '23503': 'Related record not found.',
                       '23514': 'A value is not allowed.', '22P02': 'Invalid input.', '23502': 'A required field is missing.' };
    const safe = new Error(friendly[error.code] || 'Request failed. Please check your input.');
    safe.code = error.code;
    throw safe;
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