import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/http.js';

const router = Router();

const SELECT = `id, name, category, difficulty, duration, calories, equipment, sets,
  repetitions, rest_time AS "restTime", description, instructions, safety_tip AS "safetyTip", image, exercises`;

// Public catalog (no personal data). Optional filters: ?category=&difficulty=&equipment=&q=
router.get('/', asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  for (const key of ['category', 'difficulty', 'equipment']) {
    if (typeof req.query[key] === 'string' && req.query[key]) {
      params.push(req.query[key]);
      where.push(`${key} = $${params.length}`);
    }
  }
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    params.push(`%${req.query.q.trim().toLowerCase()}%`);
    where.push(`lower(name) LIKE $${params.length}`);
  }
  const sql = `SELECT ${SELECT} FROM workouts ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id`;
  const { rows } = await query(sql, params);
  res.json(rows);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const { rows } = await query(`SELECT ${SELECT} FROM workouts WHERE id = $1`, [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Workout not found.');
  res.json(rows[0]);
}));

export default router;
