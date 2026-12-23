import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { query, pool } from '../db.js';
import { config } from '../config.js';
import { asyncHandler, HttpError } from '../middleware/http.js';
import { signToken } from '../middleware/auth.js';
import { fullName, emailField as email, passwordField as password } from '../lib/validators.js';
import { sendResetEmail } from '../lib/mailer.js';

const router = Router();

const RESET_TTL_MINUTES = 60;
const RESET_COOLDOWN_SECONDS = 60;

const signupSchema = z.object({ name: fullName, email, password });
const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
const forgotSchema = z.object({ email });
const resetSchema = z.object({ token: z.string().min(10).max(200), password });

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

// Signup is direct: create the account immediately without sending or verifying an email.
router.post('/signup', asyncHandler(async (req, res) => {
  const { name, email: mail, password: pw } = signupSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(pw, 10);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [mail, passwordHash],
    );
    const userId = rows[0].id;
    await client.query(
      'INSERT INTO profiles (user_id, name, email) VALUES ($1, $2, $3)',
      [userId, name, mail],
    );
    await client.query(
      'INSERT INTO settings (user_id, data) VALUES ($1, $2)',
      [userId, JSON.stringify({ mealReminders: true, workoutReminders: true, weeklyReports: false, notifications: true, privateProfile: true, shareActivity: false, theme: 'Light' })],
    );
    await client.query('COMMIT');
    res.status(201).json({ token: signToken(userId), name, email: mail });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err?.code === '23505') throw new HttpError(409, 'An account with this email already exists.');
    throw err;
  } finally {
    client.release();
  }
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email: mail, password: pw } = loginSchema.parse(req.body);
  const { rows } = await query(
    `SELECT u.id, u.password_hash, p.name FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE lower(u.email) = $1`,
    [mail],
  );
  const user = rows[0];
  const ok = await bcrypt.compare(pw, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Incorrect email or password.');
  res.json({ token: signToken(user.id), name: user.name || '', email: mail });
}));

router.post('/forgot-password', asyncHandler(async (req, res) => {
  const { email: mail } = forgotSchema.parse(req.body);
  const { rows } = await query('SELECT id FROM users WHERE lower(email) = $1', [mail]);
  if (rows[0]) {
    const recent = await query(
      `SELECT 1 FROM password_resets WHERE user_id = $1 AND created_at > now() - ($2 || ' seconds')::interval`,
      [rows[0].id, String(RESET_COOLDOWN_SECONDS)],
    );
    if (!recent.rowCount) {
      const token = crypto.randomBytes(32).toString('hex');
      // older unused links stop working as soon as a new one is requested
      await query('UPDATE password_resets SET used = true WHERE user_id = $1 AND used = false', [rows[0].id]);
      await query(
        `INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, now() + ($3 || ' minutes')::interval)`,
        [sha256(token), rows[0].id, String(RESET_TTL_MINUTES)],
      );
      const link = `${config.frontendUrls[0]}/reset-password?token=${token}`;
      try { await sendResetEmail(mail, link); } catch (err) { emailFailure(err); } // logged without the link; the answer below stays the same
    }
  }
  // Same answer whether or not the email exists, so nobody can probe which emails are registered.
  res.json({ success: true });
}));

router.post('/reset-password', asyncHandler(async (req, res) => {
  const { token, password: pw } = resetSchema.parse(req.body);
  const hash = await bcrypt.hash(pw, 10);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE password_resets SET used = true WHERE token_hash = $1 AND used = false AND expires_at > now() RETURNING user_id`,
      [sha256(token)],
    );
    if (!rows[0]) throw new HttpError(400, 'This reset link is invalid or has expired.');
    await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, rows[0].user_id]);
    await client.query('UPDATE password_resets SET used = true WHERE user_id = $1', [rows[0].user_id]);
    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}));

export default router;
