import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { asyncHandler } from '../middleware/http.js';

const router = Router();
const dateParam = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2026-12-31.');

const bodySchema = z.object({
  water: z.coerce.number().finite().min(0).max(20).optional(),
  steps: z.coerce.number().finite().min(0).max(200000).transform(Math.round).optional(),
  activity: z.coerce.number().finite().min(0).max(1440).transform(Math.round).optional(),
  goals: z.array(z.boolean()).length(4).optional(),
});

const SELECT = `water_l AS water, steps, activity_minutes AS activity, goals`;
const EMPTY = { water: 0, steps: 0, activity: 0, goals: [false, false, false, false] };

// GET /api/daily/2026-12-01
router.get('/:date', asyncHandler(async (req, res) => {
  const date = dateParam.parse(req.params.date);
  const { rows } = await query(`SELECT ${SELECT} FROM daily_logs WHERE user_id = $1 AND date = $2`, [req.userId, date]);
  res.json({ date, ...(rows[0] || EMPTY) });
}));

// PUT /api/daily/2026-12-01   body: any of { water, steps, activity, goals }
router.put('/:date', asyncHandler(async (req, res) => {
  const date = dateParam.parse(req.params.date);
  const b = bodySchema.parse(req.body);
  const { rows } = await query(
    `INSERT INTO daily_logs (user_id, date, water_l, steps, activity_minutes, goals)
     VALUES ($1, $2, COALESCE($3::numeric, 0), COALESCE($4::int, 0), COALESCE($5::int, 0), COALESCE($6::jsonb, '[false,false,false,false]'::jsonb))
     ON CONFLICT (user_id, date) DO UPDATE SET
       water_l = COALESCE($3::numeric, daily_logs.water_l),
       steps = COALESCE($4::int, daily_logs.steps),
       activity_minutes = COALESCE($5::int, daily_logs.activity_minutes),
       goals = COALESCE($6::jsonb, daily_logs.goals)
     RETURNING ${SELECT}`,
    [req.userId, date, b.water ?? null, b.steps ?? null, b.activity ?? null, b.goals ? JSON.stringify(b.goals) : null],
  );
  res.json({ date, ...rows[0] });
}));

export default router;
