import { z } from 'zod';
import { makeCrudRouter } from '../lib/crud.js';
import { assertWorkoutFullyCompleted } from './workoutProgress.js';

const num = (min, max) => z.coerce.number().finite().min(min).max(max);
const optNum = (min, max) => z.preprocess(v => (v === '' || v === undefined ? null : v), z.coerce.number().finite().min(min).max(max).nullable());
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2026-12-31.');

// ---------- /api/meals ----------
// Fields the edit screen needs but that have no column of their own are kept together in the JSONB "extra" column.
const mealExtraKeys = ['servingSize', 'servings', 'details', 'nutritionSource', 'matchedName', 'isEstimated', 'note', 'source'];
export const mealsRouter = makeCrudRouter({
  table: 'meals',
  columns: [...['category', 'name', 'calories', 'protein', 'carbs', 'fat', 'quantity', 'date'].map(k => ({ key: k, col: k })), { key: 'extra', col: 'extra' }],
  schema: z.object({
    category: z.string().trim().min(1).max(40).default('Snacks'),
    name: z.string().trim().min(1).max(200),
    calories: num(0, 20000),
    protein: num(0, 2000).default(0),
    carbs: num(0, 3000).default(0),
    fat: num(0, 2000).default(0),
    quantity: z.string().max(100).default(''),
    date,
    servingSize: z.string().max(100).optional(),
    servings: z.coerce.number().finite().optional(),
    details: z.string().max(1000).optional(),
    nutritionSource: z.string().max(100).optional(),
    matchedName: z.string().max(200).nullable().optional(),
    isEstimated: z.boolean().optional(),
    note: z.string().max(1000).optional(),
    source: z.string().max(100).optional(),
  }).transform(body => {
    const extra = {};
    for (const k of mealExtraKeys) if (body[k] !== undefined) extra[k] = body[k];
    const rest = { ...body };
    for (const k of mealExtraKeys) delete rest[k];
    return { ...rest, extra: JSON.stringify(extra) };
  }),
});

// ---------- /api/readings (vitals) ----------
export const readingsRouter = makeCrudRouter({
  table: 'readings',
  columns: ['date', 'weight', 'heart', 'systolic', 'diastolic', 'glucose', 'notes'].map(k => ({ key: k, col: k })),
  schema: z.object({
    date,
    weight: optNum(1, 500),
    heart: optNum(20, 300),
    systolic: optNum(40, 300),
    diastolic: optNum(20, 200),
    glucose: optNum(10, 1000),
    notes: z.string().max(500).default(''),
  }),
});

// ---------- /api/sleep ----------
export const sleepRouter = makeCrudRouter({
  table: 'sleep_logs',
  columns: ['date', 'bedtime', 'wakeup', 'duration', 'quality', 'notes'].map(k => ({ key: k, col: k })),
  schema: z.object({
    date,
    bedtime: z.string().max(10).default(''),
    wakeup: z.string().max(10).default(''),
    duration: num(0, 24),
    quality: z.string().max(30).default('Good'),
    notes: z.string().max(500).default(''),
  }),
});

// ---------- /api/workout-completions ----------
export const completionsRouter = makeCrudRouter({
  table: 'workout_completions',
  // a workout can only be saved as completed when every one of its steps was checked off
  beforeSave: (req, body, id) => assertWorkoutFullyCompleted(req.userId, body.workoutId, body.date, id),
  columns: [
    { key: 'workoutId', col: 'workout_id' },
    { key: 'name', col: 'name' },
    { key: 'duration', col: 'duration_seconds' },
    { key: 'calories', col: 'calories' },
    { key: 'date', col: 'date' },
  ],
  schema: z.object({
    workoutId: z.string().min(1).max(64),
    name: z.string().trim().min(1).max(200),
    duration: z.coerce.number().finite().min(0).max(86400).transform(Math.round),
    calories: z.coerce.number().finite().min(0).max(10000).transform(Math.round),
    date,
  }),
});
