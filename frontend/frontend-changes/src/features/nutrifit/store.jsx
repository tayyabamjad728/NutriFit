import { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { initialMeals, initialProfile, initialReadings, initialSleep } from './data/mockData';
import {
  tokenStore, profileService, settingsService, mealService, readingService, sleepService,
  completionService, dailyService,
} from './services/api';

const NutriFitContext = createContext(null);

const DEFAULT_SETTINGS = { mealReminders: true, workoutReminders: true, weeklyReports: false, notifications: true, privateProfile: true, shareActivity: false, theme: 'Light' };
const DEFAULT_GOALS = [true, false, true, false];

// Local "today" as YYYY-MM-DD (the user's own timezone).
export const todayString = () => new Date().toLocaleDateString('en-CA');

// Keeps a list (meals, readings...) in sync with the server. Pages keep calling setMeals(...) etc. exactly as before;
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
          service.save(JSON.parse(json)).catch(() => known.current.delete(id)); // retry on next change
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

// Same idea for a single object (profile, settings, today's water/goals).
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
  const [profile, setProfile] = useState(initialProfile);
  const [meals, setMeals] = useState(initialMeals);
  const [water, setWater] = useState(1.5);
  const [readings, setReadings] = useState(initialReadings);
  const [sleep, setSleep] = useState(initialSleep);
  const [completedWorkouts, setCompletedWorkouts] = useState([]);
  const [goals, setGoals] = useState(DEFAULT_GOALS);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [session, setSession] = useState({ demo: true });
  const [synced, setSynced] = useState(false); // true once server data has been loaded

  const primeProfile = useObjectSync(profile, synced, profileService.save);
  const primeSettings = useObjectSync(settings, synced, settingsService.save);
  const daily = useMemo(() => ({ water, goals }), [water, goals]);
  const saveDaily = useCallback(d => dailyService.save(todayString(), d), []);
  const primeDaily = useObjectSync(daily, synced, saveDaily);
  const primeMeals = useCollectionSync(meals, synced, mealService);
  const primeReadings = useCollectionSync(readings, synced, readingService);
  const primeSleep = useCollectionSync(sleep, synced, sleepService);
  const primeCompleted = useCollectionSync(completedWorkouts, synced, completionService);

  // Load everything from the server whenever the user logs in (or reloads the page while logged in).
  useEffect(() => {
    if (session === null) {
      // logged out: forget the token and go back to the local demo data
      tokenStore.clear();
      setSynced(false);
      setProfile(initialProfile); setMeals(initialMeals); setReadings(initialReadings); setSleep(initialSleep);
      setCompletedWorkouts([]); setGoals(DEFAULT_GOALS); setWater(1.5); setSettings(DEFAULT_SETTINGS);
      return undefined;
    }
    if (!tokenStore.get()) return undefined;
    let cancelled = false;
    Promise.all([
      profileService.get(), settingsService.get(), mealService.list(), readingService.list(),
      sleepService.list(), completionService.list(), dailyService.get(todayString()),
    ]).then(([p, s, m, r, sl, c, d]) => {
      if (cancelled) return;
      const mergedSettings = { ...DEFAULT_SETTINGS, ...s };
      primeProfile(p); primeSettings(mergedSettings); primeMeals(m); primeReadings(r); primeSleep(sl); primeCompleted(c);
      primeDaily({ water: d.water, goals: d.goals });
      setProfile(p); setSettings(mergedSettings); setMeals(m); setReadings(r); setSleep(sl);
      setCompletedWorkouts(c); setWater(d.water); setGoals(d.goals);
      setSynced(true);
    }).catch(err => {
      if (err.status === 401) { tokenStore.clear(); setSession(null); }
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session === null ? 'out' : session?.email || 'in']);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => document.documentElement.classList.toggle('dark', settings.theme === 'Dark' || (settings.theme === 'System' && media.matches));
    update(); media.addEventListener('change', update); return () => media.removeEventListener('change', update);
  }, [settings.theme]);

  return <NutriFitContext.Provider value={{ profile, setProfile, meals, setMeals, water, setWater, readings, setReadings, sleep, setSleep, completedWorkouts, setCompletedWorkouts, goals, setGoals, settings, setSettings, session, setSession }}>{children}</NutriFitContext.Provider>;
}
export function useNutriFit() { const context = useContext(NutriFitContext); if (!context) throw new Error('NutriFitProvider is required'); return context; }
