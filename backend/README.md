# NutriFit backend (Express + PostgreSQL)

## 1. Install (one time)
- **Node.js 18 or newer** (https://nodejs.org) — check with `node -v`
- **A PostgreSQL database** — easiest: a free one from https://neon.tech or https://supabase.com
  (copy its "connection string"). Or install PostgreSQL locally.

## 2. Run the backend
```bash
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
```
Open `.env` and set:
- `DATABASE_URL` = your Postgres connection string (set `DATABASE_SSL=true` for Neon/Supabase)
- `JWT_SECRET` = a long random string (command is inside `.env.example`)

Then:
```bash
npm run setup     # creates the tables + loads the 30 workouts
npm run dev       # starts the API on http://localhost:4000
```
Check it: open http://localhost:4000/api/health → `{"status":"ok",...}`

## 3. Connect the frontend
Copy the files from `frontend-changes/` into your frontend project (same paths — say "replace" when asked):

| File | What it does |
|---|---|
| `src/features/nutrifit/services/api.js` | REPLACE – real API calls instead of mocks |
| `src/features/nutrifit/store.jsx` | REPLACE – loads your data from the server and saves changes automatically |
| `src/features/nutrifit/pages/Auth.jsx` | REPLACE – password reset now calls the backend |
| `src/features/nutrifit/pages/Analytics.jsx` | REPLACE – charts use real data when logged in |
| `.env` | ADD in the frontend root folder – `VITE_API_URL=http://localhost:4000/api` |

Restart the frontend (`bun run dev`), sign up, and add a meal — then refresh the page; it stays.

## API list
Public: `POST /api/auth/signup | login | forgot-password | reset-password`, `GET /api/workouts`, `GET /api/workouts/:id`,
`POST /api/nutrition/estimate`, `GET /api/nutrition/search?q=`, `GET /api/health`

Needs `Authorization: Bearer <token>`:
`GET|PUT /api/profile`, `GET|PUT /api/settings`,
`GET /api/meals`, `PUT|DELETE /api/meals/:id` (same for `/readings`, `/sleep`, `/workout-completions`),
`GET|PUT /api/daily/:YYYY-MM-DD` (water, steps, activity, goals), `GET /api/analytics?range=week|month`, `POST /api/assistant`

## Notes
- **Password reset email:** no email service is connected yet. The reset link is printed in the backend terminal. Plug in Resend/SendGrid in `src/routes/auth.js` (marked TODO).
- **Real AI assistant (optional):** put `ANTHROPIC_API_KEY` in `.env`. Without it, the built-in answers are used. Medical questions always get the safe fixed answer.
- **Deploy:** Render / Railway / Fly. Set the same env vars, build command `npm install`, start command `npm start`, run `npm run setup` once. Set `FRONTEND_URL` to your real frontend URL and `NODE_ENV=production`.
- **Tests:** `npm test` (nutrition logic).
- Steps and activity minutes are stored and charted but the app has no screen to enter them yet.
