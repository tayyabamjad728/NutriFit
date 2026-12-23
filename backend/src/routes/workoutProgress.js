import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/http.js';

const router = Router();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2026-12-31.');
const saveSchema = z.object({
  date,
  completedSteps: z.array(z.number().int().min(0).max(100)).max(100),
  elapsedSeconds: z.coerce.number().finite().min(0).max(86400).transform(Math.round).default(0),
});

async function stepCount(workoutId) {
  const { rows } = await query('SELECT jsonb_array_length(exercises) AS n FROM workouts WHERE id = $1', [workoutId]);
  if (!rows[0]) throw new HttpError(404, 'Workout not found.');
  return rows[0].n;
}

// Called before a completion is stored: every step must be checked, as recorded on the server.
export async function assertWorkoutFullyCompleted(userId, workoutId, day, completionId) {
  const total = await stepCount(workoutId);
  if (!total) return;
  // re-saving a completion that is already stored (an edit/retry) is allowed
  const existing = await query('SELECT 1 FROM workout_completions WHERE id = $1 AND user_id = $2', [completionId, userId]);
  if (existing.rowCount) return;
  const { rows } = await query('SELECT completed_steps FROM workout_progress WHERE user_id = $1 AND workout_id = $2 AND date = $3', [userId, workoutId, day]);
  const done = new Set((rows[0]?.completed_steps || []).filter(i => i >= 0 && i < total));
  if (done.size < total) throw new HttpError(400, `Complete all ${total} steps before finishing this workout (${done.size} done).`);
}

// GET /api/workout-progress?date=2026-12-23 -> [{ workoutId, completedSteps, elapsedSeconds }]
router.get('/', asyncHandler(async (req, res) => {
  const day = date.parse(req.query.date);
  const { rows } = await query(
    'SELECT workout_id AS "workoutId", completed_steps AS "completedSteps", elapsed_seconds AS "elapsedSeconds" FROM workout_progress WHERE user_id = $1 AND date = $2',
    [req.userId, day],
  );
  res.json(rows);
}));

router.put('/:workoutId', asyncHandler(async (req, res) => {
  const workoutId = String(req.params.workoutId).slice(0, 64);
  const body = saveSchema.parse(req.body);
  const total = await stepCount(workoutId);
  const steps = [...new Set(body.completedSteps)].filter(i => i < total).sort((a, b) => a - b);
  await query(
    `INSERT INTO workout_progress (user_id, workout_id, date, completed_steps, elapsed_seconds) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, workout_id, date) DO UPDATE SET completed_steps = EXCLUDED.completed_steps, elapsed_seconds = EXCLUDED.elapsed_seconds, updated_at = now()`,
    [req.userId, workoutId, body.date, JSON.stringify(steps), body.elapsedSeconds],
  );
  res.json({ workoutId, completedSteps: steps, elapsedSeconds: body.elapsedSeconds, totalSteps: total });
}));

router.delete('/:workoutId', asyncHandler(async (req, res) => {
  const day = date.parse(req.query.date);
  await query('DELETE FROM workout_progress WHERE user_id = $1 AND workout_id = $2 AND date = $3', [req.userId, String(req.params.workoutId), day]);
  res.json({ success: true });
}));

export default router;
