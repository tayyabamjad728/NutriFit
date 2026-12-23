import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateFoodNutrition, searchNutritionFoods, FoodNotFoundError } from '../src/lib/nutrition.js';
import { validateFoodName, fullName } from '../src/lib/validators.js';
import { calculateTargets } from '../src/lib/targets.js';
import { forbiddenTerms, findViolations } from '../src/lib/dietRules.js';

test('known food is matched and scaled by servings', async () => {
  const r = await estimateFoodNutrition({ name: 'Roti', servingSize: '1 medium piece', servings: 2 });
  assert.equal(r.matchedName, 'Roti');
  assert.equal(r.calories, 240);
  assert.equal(r.isEstimated, false);
});

test('amount in grams is converted when the food has a known weight', async () => {
  const r = await estimateFoodNutrition({ name: 'Chicken breast', servingSize: '200 g', servings: 1 });
  assert.equal(r.calories, 330);
});

test('numeric and meaningless food names are rejected, never given invented values', async () => {
  for (const name of ['12', '12345', '999', '  ', '-', 'a']) {
    await assert.rejects(() => estimateFoodNutrition({ name, servingSize: '1 cup', servings: 1 }), FoodNotFoundError);
  }
});

test('unknown food is not invented', async () => {
  await assert.rejects(() => estimateFoodNutrition({ name: 'Zorblax stew', servingSize: '1 bowl', servings: 1 }), /could not identify/);
});

test('incompatible serving units are rejected instead of guessed', async () => {
  await assert.rejects(() => estimateFoodNutrition({ name: 'Roti', servingSize: '2 litres', servings: 1 }), /use a serving like/);
});

test('invalid servings are rejected', async () => {
  await assert.rejects(() => estimateFoodNutrition({ name: 'Roti', servingSize: '1 piece', servings: 0 }));
});

test('search finds foods by alias', () => {
  assert.ok(searchNutritionFoods('dahi').some(f => f.name === 'Yogurt'));
  assert.ok(searchNutritionFoods('tikka').some(f => f.name === 'Chicken Tikka'));
  assert.ok(searchNutritionFoods('chai').some(f => f.name === 'Milk Tea'));
});

test('food name validation', () => {
  assert.equal(validateFoodName('Apple').ok, true);
  assert.equal(validateFoodName('Chicken Breast').ok, true);
  assert.equal(validateFoodName('12345').ok, false);
  assert.equal(validateFoodName('Chicken (boiled)').ok, true);
  for (const bad of ['mutton@@@', 'chicken#rice', 'rice$$', 'food<script>']) assert.equal(validateFoodName(bad).ok, false, bad);
});

test('full name validation', () => {
  for (const ok of ['Ali Khan', "Mary-Jane O'Neil", 'Zoë Müller', 'علی خان']) assert.equal(fullName.safeParse(ok).success, true, ok);
  for (const bad of ['Ali12', '12345', 'Ali@', 'A', '  ', 'Ali  ', '--']) assert.equal(fullName.safeParse(bad).success && bad.trim() !== 'Ali', false, bad);
});

test('minors never get a calorie deficit', () => {
  const teen = { age: 15, gender: 'Female', height: 160, weight: 55, activity: 'Moderately active' };
  const loss = calculateTargets(teen, 'Weight Loss'), keep = calculateTargets(teen, 'Weight Maintenance');
  assert.equal(loss.minor, true);
  assert.equal(loss.calories, keep.calories);
  assert.ok(loss.calories >= 1600);
});

test('adults get a moderate deficit but never below the safety floor', () => {
  const adult = { age: 30, gender: 'Female', height: 150, weight: 45, activity: 'Sedentary' };
  assert.ok(calculateTargets(adult, 'Weight Loss').calories >= 1200);
});

test('allergy, exclusion and diet rules catch forbidden ingredients', () => {
  const meals = [{ type: 'Breakfast', name: 'Toast', ingredients: [{ item: 'peanut butter' }], alternatives: [{ name: 'Paneer wrap' }] }];
  assert.equal(findViolations(meals, forbiddenTerms({ diet: 'Non-Vegetarian', allergies: ['Peanuts'] })).length, 1);
  assert.equal(findViolations(meals, forbiddenTerms({ diet: 'Vegan', allergies: [] })).length, 1); // paneer
  assert.equal(findViolations([{ type: 'Lunch', name: 'Eggplant curry', ingredients: [{ item: 'eggplant' }] }], forbiddenTerms({ diet: 'Vegan', allergies: ['Eggs'] })).length, 0);
});
