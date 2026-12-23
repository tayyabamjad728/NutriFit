import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/http.js';

/**
 * Builds a per-user collection router:
 *   GET    /        list all rows of the logged-in user
 *   PUT    /:id     create-or-update (the frontend generates the id)
 *   DELETE /:id     delete
 *
 * columns: [{ key: 'workoutId', col: 'workout_id' }, ...]  (key = JSON name, col = DB column)
 * A column named 'extra' (JSONB) is spread back into the returned object on read.
 * schema:  zod object validating the body (keys use the JSON names)
 */
export function makeCrudRouter({ table, columns, schema, orderBy = 'date, created_at', beforeSave }) {
  const flatten = ({ extra, ...row }) => (extra ? { ...extra, ...row } : row);
  const router = Router();
  const select = ['id', ...columns.map(c => (c.key === c.col ? c.col : `${c.col} AS "${c.key}"`))].join(', ');
  const colNames = columns.map(c => c.col);

  const upsertSql =
    `INSERT INTO ${table} (id, user_id, ${colNames.join(', ')}) ` +
    `VALUES ($1, $2, ${colNames.map((_, i) => `$${i + 3}`).join(', ')}) ` +
    `ON CONFLICT (id) DO UPDATE SET ${colNames.map(c => `${c} = EXCLUDED.${c}`).join(', ')} ` +
    `WHERE ${table}.user_id = EXCLUDED.user_id ` +
    `RETURNING ${select}`;

  router.get('/', asyncHandler(async (req, res) => {
    const { rows } = await query(`SELECT ${select} FROM ${table} WHERE user_id = $1 ORDER BY ${orderBy}`, [req.userId]);
    res.json(rows.map(flatten));
  }));

  router.put('/:id', asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    if (id.length < 1 || id.length > 64) throw new HttpError(400, 'Invalid id.');
    const body = schema.parse(req.body);
    if (beforeSave) await beforeSave(req, body, id);
    const values = columns.map(c => (body[c.key] === undefined ? null : body[c.key]));
    const { rows } = await query(upsertSql, [id, req.userId, ...values]);
    if (!rows.length) throw new HttpError(409, 'This id already belongs to another record.');
    res.json(flatten(rows[0]));
  }));

  router.delete('/:id', asyncHandler(async (req, res) => {
    await query(`DELETE FROM ${table} WHERE id = $1 AND user_id = $2`, [String(req.params.id), req.userId]);
    res.json({ success: true });
  }));

  return router;
}
