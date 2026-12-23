import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/http.js';
import { config } from '../config.js';
import { fullName } from '../lib/validators.js';

export const profileRouter = Router();
export const settingsRouter = Router();

const num = (min, max) => z.coerce.number().finite().min(min).max(max);

const profileSchema = z.object({
  name: fullName,
  email: z.string().trim().toLowerCase().email().max(254),
  age: num(config.minAge, 120).refine(Number.isFinite, 'Enter a valid age.'),
  gender: z.string().max(40).default('Prefer not to say'),
  height: num(50, 250),
  weight: num(1, 500),
  targetWeight: num(1, 500),
  goal: z.string().max(80).default('Stay fit & healthy'),
  activity: z.string().max(80).default('Moderately active'),
  diet: z.string().max(80).default('Balanced'),
  concerns: z.string().max(1000).default(''),
  allergies: z.string().max(500).default(''),
  exclusions: z.string().max(500).default(''),
  // data URL of the profile picture (the frontend limits files to 5 MB)
  avatar: z.string().max(8_000_000).default(''),
  onboarded: z.boolean().optional(),
});

const PROFILE_SELECT = `name, email, age, gender, height, weight, target_weight AS "targetWeight", goal, activity, diet, concerns, allergies, exclusions, avatar, onboarded`;

profileRouter.get('/', asyncHandler(async (req, res) => {
  const { rows } = await query(`SELECT ${PROFILE_SELECT} FROM profiles WHERE user_id = $1`, [req.userId]);
  if (!rows[0]) throw new HttpError(404, 'Profile not found.');
  res.json(rows[0]);
}));

profileRouter.put('/', asyncHandler(async (req, res) => {
  const p = profileSchema.parse(req.body);
  // the login email and the profile email are the same thing
  try {
    await query('UPDATE users SET email = $2 WHERE id = $1 AND lower(email) <> $2', [req.userId, p.email]);
  } catch (err) {
    if (err?.code === '23505') throw new HttpError(409, 'That email address is already used by another account.');
    throw err;
  }
  const { rows } = await query(
    `UPDATE profiles SET name=$2, email=$3, age=$4, gender=$5, height=$6, weight=$7, target_weight=$8,
       goal=$9, activity=$10, diet=$11, concerns=$12, avatar=$13, onboarded=COALESCE($14::boolean, onboarded), allergies=$15, exclusions=$16, updated_at=now()
     WHERE user_id=$1 RETURNING ${PROFILE_SELECT}`,
    [req.userId, p.name, p.email, Math.round(p.age), p.gender, p.height, p.weight, p.targetWeight, p.goal, p.activity, p.diet, p.concerns, p.avatar, p.onboarded ?? null, p.allergies, p.exclusions],
  );
  if (!rows[0]) throw new HttpError(404, 'Profile not found.');
  res.json(rows[0]);
}));

const settingsSchema = z.object({
  mealReminders: z.boolean().default(true),
  workoutReminders: z.boolean().default(true),
  weeklyReports: z.boolean().default(false),
  notifications: z.boolean().default(true),
  privateProfile: z.boolean().default(true),
  shareActivity: z.boolean().default(false),
  theme: z.enum(['Light', 'Dark', 'System']).default('Light'),
});

settingsRouter.get('/', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT data FROM settings WHERE user_id = $1', [req.userId]);
  res.json(settingsSchema.parse(rows[0]?.data || {}));
}));

settingsRouter.put('/', asyncHandler(async (req, res) => {
  const data = settingsSchema.parse(req.body);
  await query(
    `INSERT INTO settings (user_id, data) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data`,
    [req.userId, JSON.stringify(data)],
  );
  res.json(data);
}));
