import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/http.js';
import authRouter from './routes/auth.js';
import { profileRouter, settingsRouter } from './routes/profile.js';
import { mealsRouter, readingsRouter, sleepRouter, completionsRouter } from './routes/collections.js';
import dailyRouter from './routes/daily.js';
import workoutsRouter from './routes/workouts.js';
import nutritionRouter from './routes/nutrition.js';
import analyticsRouter from './routes/analytics.js';
import assistantRouter from './routes/assistant.js';
import dietPlanRouter from './routes/dietPlan.js';
import workoutProgressRouter from './routes/workoutProgress.js';
import { config } from './config.js';

// If the website has been copied into backend/public (see scripts/copy-frontend.js), this server serves it too.
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const serveFrontend = fs.existsSync(path.join(publicDir, 'index.html'));

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // correct client IPs behind Render/Railway/Heroku style proxies

  // The website's own inline scripts would be blocked by helmet's default policy, so it is relaxed only when the website is served from here.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, ...(serveFrontend ? { contentSecurityPolicy: false } : {}) }));
  app.use(cors({
    origin(origin, cb) {
      // no Origin header = curl/Postman/server-to-server: allow
      if (!origin || config.frontendUrls.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  }));

  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
    message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
  });
  const assistantLimiter = rateLimit({
    windowMs: 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
    message: { error: 'You are sending messages too quickly. Please slow down.' },
  });

  const dietPlanLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
    message: { error: 'You have generated many plans recently. Please try again later.' },
  });

  // The profile picture is sent as a data URL (up to ~5 MB image), so this route gets a bigger body limit.
  app.use('/api/profile', express.json({ limit: '8mb' }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

  // public app settings the frontend needs (e.g. the minimum age shown in forms)
  app.get('/api/config', (req, res) => res.json({ minAge: config.minAge }));

  // public
  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/workouts', workoutsRouter);
  app.use('/api/nutrition', nutritionRouter);

  // logged-in only
  app.use('/api/profile', requireAuth, profileRouter);
  app.use('/api/settings', requireAuth, settingsRouter);
  app.use('/api/meals', requireAuth, mealsRouter);
  app.use('/api/readings', requireAuth, readingsRouter);
  app.use('/api/sleep', requireAuth, sleepRouter);
  app.use('/api/daily', requireAuth, dailyRouter);
  app.use('/api/workout-completions', requireAuth, completionsRouter);
  app.use('/api/analytics', requireAuth, analyticsRouter);
  app.use('/api/diet-plan', requireAuth, dietPlanLimiter, dietPlanRouter);
  app.use('/api/workout-progress', requireAuth, workoutProgressRouter);
  app.use('/api/assistant', requireAuth, assistantLimiter, assistantRouter);

  if (serveFrontend) {
    app.use(express.static(publicDir, { index: false, maxAge: '1h' }));
    // every non-API address opens the website (it handles /login, /profile... itself)
    app.get(/^\/(?!api(\/|$)).*/, (req, res) => res.sendFile(path.join(publicDir, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
