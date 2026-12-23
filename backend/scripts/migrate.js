import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool } from '../src/db.js';

const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'schema.sql'), 'utf8');
try {
  await pool.query(sql);
  console.log('Database tables are ready.');
} catch (err) {
  console.error('Migration failed:', err.code, err.message);
  if (err.errors) err.errors.forEach(e => console.error(' -', e.code, e.address, e.port, e.message));
  console.error('Using host:', new URL(process.env.DATABASE_URL).hostname);
  process.exitCode = 1;
} finally {
  await pool.end();
}