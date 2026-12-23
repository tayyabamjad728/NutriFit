
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';

import {
  initialMeals,
  initialProfile,
  initialReadings,
  initialSleep,
} from './data/mockData';

import {
  tokenStore,
  profileService,
  settingsService,
  mealService,
  readingService,
  sleepService,
  completionService,
  dailyService,
} from './services/api';

const NutriFitContext = createContext(null);

const DEFAULT_SETTINGS = {
  mealReminders: true,
  workoutReminders: true,
  weeklyReports: false,
  notifications: true,
  privateProfile: true,
  shareActivity: false,
  theme: 'Light',
};

const DEFAULT_GOALS = [true, false, true, false];

// Local today as YYYY-MM-DD
export const todayString = () => new Date().toLocaleDateString('en-CA');

// Collection synchronization
function useCollectionSync(items, enabled, service) {
  const known = useRef(new Map());

  const prime = useCallback((list) => {
    known.current = new Map(
      list.map((item) => [item.id, JSON.stringify(item)])
    );
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    const timer = setTimeout(() => {
      const current = new Map(
        items.map((item) => [item.id, JSON.stringify(item)])
      );

      for (const [id, json] of current) {
        if (known.current.get(id) !== json) {
          known.current.set(id, json);

          service.save(JSON.parse(json)).catch(() => {
            known.current.delete(id);
          });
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

// Object synchronization
function useObjectSync(value, enabled, save) {
  const last = useRef('');

  const prime = useCallback((v) => {
    last.current = JSON.stringify(v);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    const json = JSON.stringify(value);

    if (json === last.current) return undefined;

    const timer = setTimeout(() => {
      last.current = json;

      save(value).catch(() => {
        last.current = '';
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [value, enabled, save]);

  return prime;
}

export function NutriFitProvider({ children }) {
  // Initial application state
  const [profile, setProfile] = useState(initialProfile);
  const [meals, setMeals] = useState(initialMeals);
  const [water, setWater] = useState(1.5);
  const [steps, setSteps] = useState(0);
  const [readings, setReadings] = useState(initialReadings);
  const [sleep, setSleep] = useState(initialSleep);
  const [completedWorkouts, setCompletedWorkouts] = useState([]);
  const [goals, setGoals] = useState(DEFAULT_GOALS);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  // Restore session from existing authentication token
  const [session, setSession] = useState(() =>
    tokenStore.get() ? {} : null
  );

  // Application loading and synchronization states
  const [synced, setSynced] = useState(false);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadVersion, setReloadVersion] = useState(0);

  // Retry loading server data
  const reload = useCallback(() => {
    setLoadError('');
    setReady(false);
    setReloadVersion((version) => version + 1);
  }, []);

  // Synchronization helpers
  const primeProfile = useObjectSync(
    profile,
    synced,
    profileService.save
  );

  const primeSettings = useObjectSync(
    settings,
    synced,
    settingsService.save
  );

  const daily = useMemo(
    () => ({ water, goals, steps }),
    [water, goals, steps]
  );

  const saveDaily = useCallback(
    (data) => dailyService.save(todayString(), data),
    []
  );

  const primeDaily = useObjectSync(
    daily,
    synced,
    saveDaily
  );

  const primeMeals = useCollectionSync(
    meals,
    synced,
    mealService
  );

  const primeReadings = useCollectionSync(
    readings,
    synced,
    readingService
  );

  const primeSleep = useCollectionSync(
    sleep,
    synced,
    sleepService
  );

  const primeCompleted = useCollectionSync(
    completedWorkouts,
    synced,
    completionService
  );

  // Load authenticated user data from backend
  useEffect(() => {
    // Logged out state
    if (session === null) {
      tokenStore.clear();

      setSynced(false);
      setReady(false);
      setLoadError('');

      setProfile(initialProfile);
      setMeals(initialMeals);
      setReadings(initialReadings);
      setSleep(initialSleep);
      setCompletedWorkouts([]);
      setGoals(DEFAULT_GOALS);
      setWater(1.5);
      setSteps(0);
      setSettings(DEFAULT_SETTINGS);

      return undefined;
    }

    // No authentication token available
    if (!tokenStore.get()) {
      setSession(null);
      return undefined;
    }

    let cancelled = false;

    setReady(false);
    setLoadError('');
    setSynced(false);

    const loadUserData = async () => {
      try {
        const [
          userProfile,
          userSettings,
          userMeals,
          userReadings,
          userSleep,
          userCompletions,
          dailyData,
        ] = await Promise.all([
          profileService.get(),
          settingsService.get(),
          mealService.list(),
          readingService.list(),
          sleepService.list(),
          completionService.list(),
          dailyService.get(todayString()),
        ]);

        if (cancelled) return;

        const mergedSettings = {
          ...DEFAULT_SETTINGS,
          ...userSettings,
        };

        const dailyWater = dailyData?.water ?? 1.5;
        const dailySteps = Number.isFinite(Number(dailyData?.steps)) ? Number(dailyData.steps) : 0;
        const dailyGoals = dailyData?.goals ?? DEFAULT_GOALS;

        // Prime synchronization before updating states
        primeProfile(userProfile);
        primeSettings(mergedSettings);
        primeMeals(userMeals);
        primeReadings(userReadings);
        primeSleep(userSleep);
        primeCompleted(userCompletions);

        primeDaily({
          water: dailyWater,
          goals: dailyGoals,
          steps: dailySteps,
        });

        // Update application state
        setProfile(userProfile);
        setSettings(mergedSettings);
        setMeals(userMeals);
        setReadings(userReadings);
        setSleep(userSleep);
        setCompletedWorkouts(userCompletions);
        setWater(dailyWater);
        setSteps(dailySteps);
        setGoals(dailyGoals);

        setSynced(true);
        setReady(true);
        setLoadError('');

      } catch (error) {
        if (cancelled) return;

        // Invalid or expired authentication token
        if (error.status === 401) {
          tokenStore.clear();
          setSession(null);
          return;
        }

        console.error('NutriFit data loading failed:', error);

        setSynced(false);
        setReady(false);

        setLoadError(
          error.message ||
          'Unable to load your NutriFit data. Please try again.'
        );
      }
    };

    loadUserData();

    return () => {
      cancelled = true;
    };
  }, [
    session === null ? 'out' : session?.email || 'in',
    reloadVersion,
  ]);

  // Theme synchronization
  useEffect(() => {
    const media = window.matchMedia(
      '(prefers-color-scheme: dark)'
    );

    const updateTheme = () => {
      const dark =
        settings.theme === 'Dark' ||
        (settings.theme === 'System' && media.matches);

      document.documentElement.classList.toggle('dark', dark);
    };

    updateTheme();

    media.addEventListener('change', updateTheme);

    return () => {
      media.removeEventListener('change', updateTheme);
    };
  }, [settings.theme]);

  // Context provider
  const contextValue = {
    profile,
    setProfile,

    meals,
    setMeals,

    water,
    setWater,

    steps,
    setSteps,

    readings,
    setReadings,

    sleep,
    setSleep,

    completedWorkouts,
    setCompletedWorkouts,

    goals,
    setGoals,

    settings,
    setSettings,

    session,
    setSession,

    // Required by AppShell
    ready,
    loadError,
    reload,
  };

  return (
    <NutriFitContext.Provider value={contextValue}>
      {children}
    </NutriFitContext.Provider>
  );
}

export function useNutriFit() {
  const context = useContext(NutriFitContext);

  if (!context) {
    throw new Error(
      'NutriFitProvider is required'
    );
  }

  return context;
}
