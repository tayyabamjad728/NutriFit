import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { asyncHandler } from '../middleware/http.js';

const router = Router();

const querySchema = z.object({
  range: z.enum(['week', 'month']).default('week'),
  // the browser sends its own local "today" so days line up with the user's timezone
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const avg = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const dayName = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });

// GET /api/analytics?range=week|month&end=2026-12-01
// Returns the same row shape as the frontend's old `weekly` / `monthly` sample arrays:
// { day, steps, activity, weight, heart, sleep, calories, water, bmi, workouts }
router.get('/', asyncHandler(async (req, res) => {
  const { range, end } = querySchema.parse(req.query);
  const endDate = end || new Date().toISOString().slice(0, 10);
  const days = range === 'week' ? 7 : 28;

  const [{ rows }, { rows: profileRows }] = await Promise.all([
    query(
      `WITH days AS (
         SELECT generate_series(($2::date - ($3::int - 1))::timestamp, $2::date::timestamp, interval '1 day')::date AS d
       )
       SELECT days.d AS date,
         COALESCE(dl.steps, 0) AS steps,
         COALESCE(dl.activity_minutes, 0) AS activity,
         COALESCE(dl.water_l, 0) AS water,
         (SELECT AVG(r.weight) FROM readings r WHERE r.user_id = $1 AND r.date = days.d) AS weight,
         (SELECT AVG(r.heart)  FROM readings r WHERE r.user_id = $1 AND r.date = days.d) AS heart,
         (SELECT SUM(s.duration) FROM sleep_logs s WHERE s.user_id = $1 AND s.date = days.d) AS sleep,
         (SELECT SUM(m.calories) FROM meals m WHERE m.user_id = $1 AND m.date = days.d) AS calories,
         (SELECT COUNT(*) FROM workout_completions w WHERE w.user_id = $1 AND w.date = days.d) AS workouts
       FROM days
       LEFT JOIN daily_logs dl ON dl.user_id = $1 AND dl.date = days.d
       ORDER BY days.d`,
      [req.userId, endDate, days],
    ),
    query('SELECT height, weight FROM profiles WHERE user_id = $1', [req.userId]),
  ]);

  const height = profileRows[0]?.height || 170;
  let lastWeight = profileRows[0]?.weight || 0;
  let lastHeart = 0;

  const daily = rows.map(r => {
    if (r.weight != null) lastWeight = r.weight;
    if (r.heart != null) lastHeart = r.heart;
    return {
      date: r.date,
      day: dayName(r.date),
      steps: r.steps,
      activity: r.activity,
      weight: round(lastWeight),
      heart: round(lastHeart, 0),
      sleep: round(r.sleep || 0),
      calories: round(r.calories || 0, 0),
      water: round(r.water),
      bmi: lastWeight ? round(lastWeight / (height / 100) ** 2) : 0,
      workouts: r.workouts,
    };
  });

  if (range === 'week') return res.json(daily);

  const weeks = [0, 1, 2, 3].map(i => {
    const chunk = daily.slice(i * 7, i * 7 + 7);
    const last = chunk[chunk.length - 1];
    const withCalories = chunk.filter(d => d.calories > 0);
    return {
      day: `Week ${i + 1}`,
      steps: round(avg(chunk.map(d => d.steps)), 0),
      activity: round(avg(chunk.map(d => d.activity)), 0),
      weight: last.weight,
      heart: round(avg(chunk.map(d => d.heart).filter(Boolean)), 0),
      sleep: round(avg(chunk.map(d => d.sleep).filter(Boolean))),
      calories: round(avg(withCalories.map(d => d.calories)), 0),
      water: round(avg(chunk.map(d => d.water))),
      bmi: last.bmi,
      workouts: chunk.reduce((a, d) => a + d.workouts, 0),
    };
  });
  res.json(weeks);
}));

export default router;
