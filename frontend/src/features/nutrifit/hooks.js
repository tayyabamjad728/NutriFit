import { useEffect, useState } from 'react';
import { nutritionService } from './services/api';
import { profileGoalToPlanner } from './data/options';

// Personalised daily calorie/macro targets from the server (null until age, height and weight are known).
export function useNutritionTargets(profile) {
  const [state, setState] = useState({ targets: null, loading: true, error: '' });
  const goal = profileGoalToPlanner(profile.goal);
  useEffect(() => {
    let live = true;
    setState(s => ({ ...s, loading: true }));
    const timer = setTimeout(() => nutritionService.targets(goal)
      .then(({ targets }) => { if (live) setState({ targets, loading: false, error: '' }); })
      .catch(err => { if (live) setState({ targets: null, loading: false, error: err.message }); }), 800); // lets the profile save reach the server first
    return () => { live = false; clearTimeout(timer); };
  }, [goal, profile.age, profile.height, profile.weight, profile.gender, profile.activity]);
  return state;
}
