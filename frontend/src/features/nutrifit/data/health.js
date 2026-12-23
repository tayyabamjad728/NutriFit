export function calculateBMI(weight, height) {
  const w = Number(weight), h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
  const value = Math.round(w / ((h / 100) ** 2) * 10) / 10;
  return { value, category: value < 18.5 ? 'Underweight' : value < 25 ? 'Healthy range' : value < 30 ? 'Overweight' : 'Obesity range' };
}
// Sums the meals once each: a meal with the same id is never counted twice, and missing/invalid numbers count as 0.
export function nutritionTotals(meals) {
  const seen = new Set();
  const n = value => (Number.isFinite(Number(value)) ? Number(value) : 0);
  const totals = meals.reduce((sum, meal) => {
    if (meal.id !== undefined) { if (seen.has(meal.id)) return sum; seen.add(meal.id); }
    return { calories: sum.calories + n(meal.calories), protein: sum.protein + n(meal.protein), carbs: sum.carbs + n(meal.carbs), fat: sum.fat + n(meal.fat) };
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  return { calories: Math.round(totals.calories), protein: Math.round(totals.protein * 10) / 10, carbs: Math.round(totals.carbs * 10) / 10, fat: Math.round(totals.fat * 10) / 10 };
}
export function sleepHours(bedtime, wakeup) {
  if (!bedtime || !wakeup) return 0;
  const [bh, bm] = bedtime.split(':').map(Number), [wh, wm] = wakeup.split(':').map(Number);
  const minutes = ((wh * 60 + wm) - (bh * 60 + bm) + 1440) % 1440;
  return Math.round(minutes / 60 * 10) / 10;
}
