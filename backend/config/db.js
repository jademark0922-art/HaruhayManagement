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
  ssl: buildSsl(),
  max: parseInt(process.env.DB_POOL_MAX, 10) || 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  statement_timeout: 15000
});

// An idle connection dropping must not crash the server
pool.on('error', (err) => console.error('[DB POOL] idle client error:', err.message));

async function executeSecureQuery(role, queryText, queryParams = []) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL TIME ZONE 'Asia/Manila'`);   // CURRENT_DATE = Philippine date
    await client.query(`SELECT set_config('app.current_role', $1, true)`, [role]);
    const result = await client.query(queryText, queryParams);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === 'P0001') { error.status = 400; throw error; }   // our own RAISE EXCEPTION messages
    console.error('[DB ERROR]', error.code, error.message);
    const friendly = { '23505': 'Record already exists.', '23503': 'Related record not found.',
                       '23514': 'A value is not allowed.', '22P02': 'Invalid input.', '23502': 'A required field is missing.' };
    const safe = new Error(friendly[error.code] || 'Request failed. Please check your input.');
    safe.code = error.code;
    safe.status = error.code === '23505' ? 409 : (friendly[error.code] ? 400 : 500);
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

async function isAgentActive(agentId) {
    if (!Number.isInteger(agentId)) return false;
    const r = await pool.query('SELECT app.fn_agent_is_active($1) AS ok', [agentId]);
    return r.rows[0].ok === true;
}

module.exports = { executeSecureQuery, pool, checkIfTokenBlacklisted, isAgentActive };