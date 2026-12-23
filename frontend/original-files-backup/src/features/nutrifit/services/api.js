import axios from 'axios';
import { workouts as sampleWorkouts } from '@/data/workouts';

// ---- connection ------------------------------------------------------------
// Set VITE_API_URL in the frontend ".env" file (see backend/README.md). Default = local backend.
const API_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'nutrifit_token';

export const tokenStore = {
  get() { try { return typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null; } catch { return null; } },
  set(token) { try { window.localStorage.setItem(TOKEN_KEY, token); } catch { /* storage blocked */ } },
  clear() { try { window.localStorage.removeItem(TOKEN_KEY); } catch { /* storage blocked */ } },
};

// Set only by sign-up, so the welcome form (age, height, goals...) is shown after sign-up and never after a normal log in.
const NEW_USER_KEY = 'nutrifit_new_user';
export const newUserFlag = {
  get() { try { return typeof window !== 'undefined' && window.localStorage.getItem(NEW_USER_KEY) === '1'; } catch { return false; } },
  set() { try { window.localStorage.setItem(NEW_USER_KEY, '1'); } catch { /* storage blocked */ } },
  clear() { try { window.localStorage.removeItem(NEW_USER_KEY); } catch { /* storage blocked */ } },
};

export const apiClient = axios.create({ baseURL: API_URL, timeout: 15000 });
apiClient.interceptors.request.use(config => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Every request goes through call() so pages always receive a normal Error with a readable message.
async function call(promise) {
  try {
    return (await promise).data;
  } catch (err) {
    const error = new Error(
      err?.response?.data?.error ||
      (err?.response ? 'Something went wrong. Please try again.' : 'Cannot reach the server. Check that the backend is running.'),
    );
    error.status = err?.response?.status;
    error.code = err?.response?.data?.code;
    error.retryAfter = err?.response?.data?.retryAfter;
    throw error;
  }
}

// ---- auth ------------------------------------------------------------------
export const authService = {
  async login({ email, password }) {
    const data = await call(apiClient.post('/auth/login', { email, password }));
    newUserFlag.clear();
    tokenStore.set(data.token);
    return { email: data.email, name: data.name };
  },
  // Step 1: the server stores a pending sign-up and emails a 6-digit code. No account or token exists yet.
  signup({ name, email, password }) {
    return call(apiClient.post('/auth/signup', { name, email, password }));
  },
  // Step 2: confirm the emailed code. Only now does the account exist and a token come back.
  async verifyOtp({ email, code }) {
    const data = await call(apiClient.post('/auth/verify-otp', { email, code }));
    newUserFlag.set();
    tokenStore.set(data.token);
    return { email: data.email, name: data.name };
  },
  resendOtp(email) {
    return call(apiClient.post('/auth/resend-otp', { email }));
  },
  async forgotPassword(email) {
    return call(apiClient.post('/auth/forgot-password', { email }));
  },
  async resetPassword({ token, password }) {
    return call(apiClient.post('/auth/reset-password', { token, password }));
  },
  logout() { tokenStore.clear(); },
  isLoggedIn() { return Boolean(tokenStore.get()); },
};

// public app settings (minimum age etc.); falls back to the same default the server uses
export const configService = {
  async get() {
    try { return await call(apiClient.get('/config')); } catch { return { minAge: 13 }; }
  },
};

// ---- user data (used by store.jsx) ----------------------------------------
export const profileService = {
  get: () => call(apiClient.get('/profile')),
  save: profile => call(apiClient.put('/profile', profile)),
};
export const settingsService = {
  get: () => call(apiClient.get('/settings')),
  save: settings => call(apiClient.put('/settings', settings)),
};
const collection = path => ({
  list: () => call(apiClient.get(path)),
  save: item => call(apiClient.put(`${path}/${encodeURIComponent(item.id)}`, item)),
  remove: id => call(apiClient.delete(`${path}/${encodeURIComponent(id)}`)),
});
export const mealService = collection('/meals');
export const readingService = collection('/readings');
export const sleepService = collection('/sleep');
export const completionService = collection('/workout-completions');
export const dailyService = {
  get: date => call(apiClient.get(`/daily/${date}`)),
  save: (date, patch) => call(apiClient.put(`/daily/${date}`, patch)),
};
export const analyticsService = {
  get: (range, end) => call(apiClient.get('/analytics', { params: { range, end } })),
};

// ---- assistant -------------------------------------------------------------
export const assistantService = {
  async send(message, history = []) {
    if (!tokenStore.get()) return 'Please log in to chat with the assistant.';
    const data = await call(apiClient.post('/assistant', { message, history: history.slice(-10).map(m => ({ role: m.role, text: String(m.text).slice(0, 4000) })) }));
    return data.reply;
  },
};

// ---- nutrition (real lookups only: if the server cannot identify a food it says so, nothing is invented) ----
export const nutritionService = {
  estimate: foodDetails => call(apiClient.post('/nutrition/estimate', foodDetails)),
  search: query => call(apiClient.get('/nutrition/search', { params: { q: query } })),
  targets: goal => call(apiClient.get('/diet-plan/targets', { params: goal ? { goal } : {} })),
};

// ---- AI diet plans ---------------------------------------------------------
export const dietPlanService = {
  generate: input => call(apiClient.post('/diet-plan/generate', input, { timeout: 120000 })),
  latest: date => call(apiClient.get('/diet-plan', { params: { date } })),
};

// ---- per-step workout progress ---------------------------------------------
export const workoutProgressService = {
  list: date => call(apiClient.get('/workout-progress', { params: { date } })),
  save: (workoutId, body) => call(apiClient.put(`/workout-progress/${encodeURIComponent(workoutId)}`, body)),
  clear: (workoutId, date) => call(apiClient.delete(`/workout-progress/${encodeURIComponent(workoutId)}`, { params: { date } })),
};

// ---- workouts --------------------------------------------------------------
// The server stores the catalog; bundled photos (imported by Vite) are re-attached here by id.
const imageById = Object.fromEntries(sampleWorkouts.map(w => [w.id, w.image]));
export const workoutService = {
  async getAll() {
    try {
      const items = await call(apiClient.get('/workouts'));
      return items.map(w => ({ ...w, image: w.image || imageById[w.id] }));
    } catch (err) {
      if (err.status) throw err;
      return sampleWorkouts; // server unreachable -> built-in catalog
    }
  },
};
