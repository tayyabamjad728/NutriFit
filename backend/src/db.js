import pg from 'pg';
import { config } from './config.js';

// Return numbers as JS numbers and dates as plain 'YYYY-MM-DD' strings (no timezone shifting).
pg.types.setTypeParser(1700, v => (v === null ? null : parseFloat(v))); // NUMERIC
pg.types.setTypeParser(20, v => (v === null ? null : parseInt(v, 10)));  // BIGINT (COUNT)
pg.types.setTypeParser(1082, v => v);                                     // DATE

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : undefined,
  // On Netlify (serverless) every function instance keeps just one connection, so the database is never overloaded.
  max: Number(process.env.DB_POOL_MAX) || ((process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL) ? 1 : 5),
  keepAlive: true,
  idleTimeoutMillis: 10000,       // drop idle connections before the network kills them
  connectionTimeoutMillis: 10000, // fail fast instead of hanging
});

// A dropped idle connection must not crash the server.
pool.on('error', err => console.error('[db] connection problem:', err.code || err.message));

export const query = (text, params) => pool.query(text, params);
