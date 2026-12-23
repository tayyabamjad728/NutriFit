import axios from 'axios';
import { workouts as sampleWorkouts } from '@/data/workouts';
import { estimateFoodNutrition, searchNutritionFoods } from '../data/nutrition';

// ---- connection ------------------------------------------------------------
// Set VITE_API_URL in the frontend ".env" file (see backend/README.md). Default = local backend.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const TOKEN_KEY = 'nutrifit_token';

export const tokenStore = {
  get() { try { return typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null; } catch { return null; } },
  set(token) { try { window.localStorage.setItem(TOKEN_KEY, token); } catch { /* storage blocked */ } },
  clear() { try { window.localStorage.removeItem(TOKEN_KEY); } catch { /* storage blocked */ } },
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
    throw error;
  }
}

// ---- auth ------------------------------------------------------------------
export const authService = {
  async login({ email, password }) {
    const data = await call(apiClient.post('/auth/login', { email, password }));
    tokenStore.set(data.token);
    return { email: data.email, name: data.name };
  },
  async signup({ name, email, password }) {
    const data = await call(apiClient.post('/auth/signup', { name, email, password }));
    tokenStore.set(data.token);
    return { email: data.email, name: data.name };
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
  async send(message) {
    if (!tokenStore.get()) return 'Please log in to chat with the assistant.';
    const data = await call(apiClient.post('/assistant', { message }));
    return data.reply;
  },
};

// ---- nutrition (public endpoints; falls back to the local sample logic if the server is unreachable) ----
export const nutritionService = {
  async estimate(foodDetails) {
    try {
      return await call(apiClient.post('/nutrition/estimate', foodDetails));
    } catch (err) {
      if (err.status) throw err;            // server answered with an error -> show it
      return estimateFoodNutrition(foodDetails); // server unreachable -> local estimate
    }
  },
  async search(query) {
    try {
      return await call(apiClient.get('/nutrition/search', { params: { q: query } }));
    } catch (err) {
      if (err.status) throw err;
      return searchNutritionFoods(query);
    }
  },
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
