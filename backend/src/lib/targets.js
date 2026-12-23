// Personalised daily targets from the user's profile (Mifflin-St Jeor + activity factor + goal adjustment).
const ACTIVITY = { 'sedentary': 1.2, 'lightly active': 1.375, 'moderately active': 1.55, 'very active': 1.725 };

export const GOALS = ['Weight Loss', 'Weight Gain', 'Muscle Building', 'Weight Maintenance', 'General Fitness'];
// profile.goal values used by the older screens map onto the planner goals
export const GOAL_ALIASES = { 'lose weight': 'Weight Loss', 'build muscle': 'Muscle Building', 'stay fit & healthy': 'General Fitness', 'improve endurance': 'General Fitness', 'gain weight': 'Weight Gain', 'maintain weight': 'Weight Maintenance' };
export function normalizeGoal(goal) {
  const g = String(goal || '').trim();
  return GOALS.find(x => x.toLowerCase() === g.toLowerCase()) || GOAL_ALIASES[g.toLowerCase()] || 'General Fitness';
}

export function calculateTargets(profile, goalOverride) {
  const age = Number(profile.age), height = Number(profile.height), weight = Number(profile.weight);
  if (![age, height, weight].every(v => Number.isFinite(v) && v > 0)) return null;
  const female = /female/i.test(profile.gender || ''), male = /^male/i.test(profile.gender || '');
  const sexOffset = male ? 5 : female ? -161 : -78; // unknown/other genders use the midpoint
  const bmr = 10 * weight + 6.25 * height - 5 * age + sexOffset;
  const tdee = bmr * (ACTIVITY[String(profile.activity || '').toLowerCase()] || 1.55);
  const goal = normalizeGoal(goalOverride || profile.goal);
  const minor = age < 18;
  let calories = tdee, proteinPerKg = 1.2;
  if (goal === 'Weight Loss') { calories = minor ? tdee : tdee * 0.85; proteinPerKg = 1.6; } // minors: no calorie deficit
  else if (goal === 'Weight Gain') { calories = tdee * 1.12; proteinPerKg = 1.6; }
  else if (goal === 'Muscle Building') { calories = tdee * 1.08; proteinPerKg = 1.9; }
  else if (goal === 'General Fitness') { proteinPerKg = 1.3; }
  // safety floors: never plan below a sensible minimum
  const floor = minor ? 1600 : (male ? 1500 : 1200);
  calories = Math.max(calories, floor);
  const protein = Math.round(weight * proteinPerKg);
  const fat = Math.round(calories * 0.27 / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories: Math.round(calories), protein, carbs, fat, goal, bmr: Math.round(bmr), tdee: Math.round(tdee), minor };
}
