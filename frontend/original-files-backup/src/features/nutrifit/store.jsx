import { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { emptyProfile } from './data/mockData';
import { todayISO } from './data/dates';
import {
  tokenStore, profileService, settingsService, mealService, readingService, sleepService,
  completionService, dailyService,
} from './services/api';

const NutriFitContext = createContext(null);

const DEFAULT_SETTINGS = { mealReminders: true, workoutReminders: true, weeklyReports: false, notifications: true, privateProfile: true, shareActivity: false, theme: 'Light' };
const NO_GOALS = [false, false, false, false];

// Kept for older imports (Analytics page).
export const todayString = todayISO;

// Keeps a list (meals, readings...) in sync with the server. Pages keep calling setMeals(...) etc.;
// this hook compares the list with what the server already has (by id) and sends only the differences.
function useCollectionSync(items, enabled, service) {
  const known = useRef(new Map()); // id -> JSON string last saved
  const prime = useCallback(list => { known.current = new Map(list.map(i => [i.id, JSON.stringify(i)])); }, []);
  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setTimeout(() => {
      const current = new Map(items.map(i => [i.id, JSON.stringify(i)]));
      for (const [id, json] of current) {
        if (known.current.get(id) !== json) {
          known.current.set(id, json);
          service.save(JSON.parse(json)).catch(() => known.current.delete(id)); // retried on the next change
        }
      }
      for (const id of [...known.current.keys()]) {
        if (!current.has(id)) {
          known.current.delete(id);
          service.remove(id).catch(() => {});
        }
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [items, enabled, service]);
  return prime;
}

// Same idea for a single object (profile, settings, today's water/steps/goals).
function useObjectSync(value, enabled, save) {
  const last = useRef('');
  const prime = useCallback(v => { last.current = JSON.stringify(v); }, []);
  useEffect(() => {
    if (!enabled) return undefined;
    const json = JSON.stringify(value);
    if (json === last.current) return undefined;
    const timer = setTimeout(() => {
      last.current = json;
      save(value).catch(() => { last.current = ''; });
    }, 500);
    return () => clearTimeout(timer);
  }, [value, enabled, save]);
  return prime;
}

export function NutriFitProvider({ children }) {
  const [profile, setProfile] = useState(emptyProfile);
  const [meals, setMeals] = useState([]);
  const [water, setWater] = useState(0);
  const [steps, setSteps] = useState(0);
  const [readings, setReadings] = useState([]);
  const [sleep, setSleep] = useState([]);
  const [completedWorkouts, setCompletedWorkouts] = useState([]);
  const [goals, setGoals] = useState(NO_GOALS);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  // session: undefined = still checking the saved login, null = logged out, object = logged in
  const [session, setSession] = useState(undefined);
  const [ready, setReady] = useState(false);       // true once this user's data has been loaded from the server
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const primeProfile = useObjectSync(profile, ready, profileService.save);
  const primeSettings = useObjectSync(settings, ready, settingsService.save);
  const daily = useMemo(() => ({ water, steps, goals }), [water, steps, goals]);
  const saveDaily = useCallback(d => dailyService.save(todayISO(), d), []);
  const primeDaily = useObjectSync(daily, ready, saveDaily);
  const primeMeals = useCollectionSync(meals, ready, mealService);
  const primeReadings = useCollectionSync(readings, ready, readingService);
  const primeSleep = useCollectionSync(sleep, ready, sleepService);
  const primeCompleted = useCollectionSync(completedWorkouts, ready, completionService);

  // On first load: is there a saved login?
  useEffect(() => { setSession(tokenStore.get() ? { loggedIn: true } : null); }, []);

  const reload = useCallback(() => setReloadKey(k => k + 1), []);

  const loginState = session === undefined ? 'checking' : session ? 'in' : 'out';
  useEffect(() => {
    if (loginState === 'checking') return undefined;
    if (loginState === 'out') {
      // logged out: forget the token and wipe everything that belonged to the previous user
      tokenStore.clear();
      setReady(false); setLoadError('');
      setProfile(emptyProfile); setMeals([]); setReadings([]); setSleep([]); setCompletedWorkouts([]);
      setGoals(NO_GOALS); setWater(0); setSteps(0); setSettings(DEFAULT_SETTINGS);
      return undefined;
    }
    if (!tokenStore.get()) { setSession(null); return undefined; }
    let cancelled = false;
    setLoadError('');
    Promise.all([
      profileService.get(), settingsService.get(), mealService.list(), readingService.list(),
      sleepService.list(), completionService.list(), dailyService.get(todayISO()),
    ]).then(([p, s, m, r, sl, c, d]) => {
      if (cancelled) return;
      const mergedSettings = { ...DEFAULT_SETTINGS, ...s };
      primeProfile(p); primeSettings(mergedSettings); primeMeals(m); primeReadings(r); primeSleep(sl); primeCompleted(c);
      primeDaily({ water: d.water, steps: d.steps, goals: d.goals });
      setProfile(p); setSettings(mergedSettings); setMeals(m); setReadings(r); setSleep(sl);
      setCompletedWorkouts(c); setWater(d.water); setSteps(d.steps); setGoals(d.goals);
      setReady(true);
    }).catch(err => {
      if (cancelled) return;
      if (err.status === 401) { setSession(null); return; }
      setLoadError(err.message || 'Could not load your data.');
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loginState, reloadKey]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => document.documentElement.classList.toggle('dark', settings.theme === 'Dark' || (settings.theme === 'System' && media.matches));
    update(); media.addEventListener('change', update); return () => media.removeEventListener('change', update);
  }, [settings.theme]);

  const value = {
    profile, setProfile, meals, setMeals, water, setWater, steps, setSteps, readings, setReadings, sleep, setSleep,
    completedWorkouts, setCompletedWorkouts, goals, setGoals, settings, setSettings,
    session, setSession, ready, loadError, reload,
  };
  return <NutriFitContext.Provider value={value}>{children}</NutriFitContext.Provider>;
}
export function useNutriFit() { const context = useContext(NutriFitContext); if (!context) throw new Error('NutriFitProvider is required'); return context; }
