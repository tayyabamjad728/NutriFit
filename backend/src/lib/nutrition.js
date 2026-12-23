import { nutritionFoods } from './nutritionDatabase.js';
import { validateFoodName } from './validators.js';
import { config } from '../config.js';

const round = (value, digits = 1) => Number(Number(value).toFixed(digits));
const normalize = value => String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, ' ').trim();

export class FoodNotFoundError extends Error {
  constructor(message) { super(message); this.code = 'FOOD_NOT_FOUND'; }
}
export class ServingError extends Error {
  constructor(message) { super(message); this.code = 'BAD_SERVING'; }
}

export function scaleNutrition(perServing, servings) {
  const count = Number(servings);
  if (!Number.isFinite(count) || count <= 0) throw new ServingError('Number of servings must be greater than zero.');
  return {
    calories: round(Number(perServing.calories) * count, 0),
    protein: round(Number(perServing.protein) * count),
    carbs: round(Number(perServing.carbs) * count),
    fat: round(Number(perServing.fat) * count),
  };
}

const UNIT_ALIASES = { grams: 'g', gram: 'g', gm: 'g', gms: 'g', kilograms: 'kg', kilogram: 'kg', ounces: 'oz', ounce: 'oz', pounds: 'lb', pound: 'lb', lbs: 'lb',
  milliliters: 'ml', milliliter: 'ml', cups: 'cup', pieces: 'piece', 'medium pieces': 'medium piece', bowls: 'bowl', 'medium bowls': 'medium bowl',
  slices: 'slice', 'medium slices': 'medium slice', eggs: 'egg' };
const TO_GRAMS = { g: 1, kg: 1000, oz: 28.3495, lb: 453.592 };

export function parseServing(value) {
  const match = normalize(value).match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) return null;
  const raw = match[2] || 'serving';
  return { amount: Number(match[1]), unit: UNIT_ALIASES[raw] || raw };
}

// How many "database servings" the requested serving equals. Throws instead of guessing when units cannot be compared.
export function servingRatio(requestedServing, food) {
  const requested = parseServing(requestedServing), base = parseServing(food.servingSize);
  if (!requested || requested.amount <= 0) throw new ServingError('Enter a serving size such as “1 medium bowl” or “100 g”.');
  if (requested.unit === base.unit) return requested.amount / base.amount;
  if (TO_GRAMS[requested.unit] && food.servingGrams) return (requested.amount * TO_GRAMS[requested.unit]) / (base.amount * food.servingGrams);
  if (TO_GRAMS[requested.unit] && TO_GRAMS[base.unit]) return (requested.amount * TO_GRAMS[requested.unit]) / (base.amount * TO_GRAMS[base.unit]);
  throw new ServingError(`For ${food.name}, use a serving like “${food.servingSize}”${food.servingGrams ? ' or an amount in grams' : ''}.`);
}

export function findNutritionFood(foodName, foods = nutritionFoods) {
  const name = normalize(foodName);
  if (!name) return null;
  const exact = foods.find(food => [food.name, ...(food.aliases || [])].some(alias => normalize(alias) === name));
  if (exact) return exact;
  // "grilled chicken breast with rice" style names: match the longest known name that appears as whole words
  return [...foods].sort((a, b) => b.name.length - a.name.length).find(food => {
    const names = [food.name, ...(food.aliases || [])].map(normalize).filter(n => n.length > 3);
    return names.some(n => ` ${name} `.includes(` ${n} `));
  }) || null;
}

// ---- USDA FoodData Central (optional, used when the food is not in the reference list) ----
async function usdaLookup(name) {
  if (!config.usdaKey) return null;
  const url = new URL('https://api.nal.usda.gov/fdc/v1/foods/search');
  url.search = new URLSearchParams({ query: name, pageSize: '5', dataType: 'Foundation,SR Legacy', api_key: config.usdaKey }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`USDA lookup failed with status ${response.status}`);
  const data = await response.json();
  const words = normalize(name).split(' ').filter(w => w.length > 2);
  const hit = (data.foods || []).find(f => words.length && words.every(w => normalize(f.description).includes(w.replace(/s$/, ''))));
  if (!hit) return null;
  const value = (...ids) => {
    for (const id of ids) { const n = (hit.foodNutrients || []).find(x => String(x.nutrientNumber) === id); if (n && Number.isFinite(n.value)) return n.value; }
    return null;
  };
  const per100 = { calories: value('208', '957', '958'), protein: value('203'), carbs: value('205'), fat: value('204') };
  if (Object.values(per100).some(v => v === null)) return null;
  return { name: hit.description, per100, source: 'USDA FoodData Central' };
}

export async function estimateFoodNutrition(input, foods = nutritionFoods) {
  const check = validateFoodName(input.name);
  if (!check.ok) throw new FoodNotFoundError(check.error);
  const servingSize = String(input.servingSize || '').trim();
  if (!servingSize) throw new ServingError('Enter a serving size.');
  const servings = Number(input.servings);
  if (!Number.isFinite(servings) || servings <= 0) throw new ServingError('Number of servings must be greater than zero.');

  const food = findNutritionFood(check.name, foods);
  if (food) {
    const totals = scaleNutrition(food, servings * servingRatio(servingSize, food));
    return { ...totals, matchedName: food.name, source: 'NutriFit reference database', isEstimated: false, servingSize, servings,
      note: `Typical values for ${food.servingSize}, scaled to your serving. Homemade dishes vary with ingredients.` };
  }

  let usda = null;
  try { usda = await usdaLookup(check.name); } catch (err) { console.error('[nutrition]', err.message); }
  if (usda) {
    const requested = parseServing(servingSize);
    if (!requested || !TO_GRAMS[requested.unit]) throw new ServingError(`For ${usda.name}, enter the serving in grams (for example “150 g”).`);
    const grams = requested.amount * TO_GRAMS[requested.unit] * servings;
    const totals = scaleNutrition(usda.per100, grams / 100);
    return { ...totals, matchedName: usda.name, source: usda.source, isEstimated: false, servingSize, servings,
      note: `Values per 100 g from USDA FoodData Central, scaled to ${round(grams, 0)} g.` };
  }
  throw new FoodNotFoundError(`We could not identify “${check.name}”. Check the spelling or enter a more common name (for example “Chicken breast”). Nothing was added.`);
}

export function searchNutritionFoods(query, foods = nutritionFoods) {
  const text = normalize(query);
  if (!text) return [];
  return foods.filter(food => [food.name, ...(food.aliases || [])].some(value => normalize(value).includes(text))).slice(0, 6);
}
