# Automatic nutrition calculation

## User flow

1. Choose **Add meal**, enter a food name, serving size, number of servings, and meal category.
2. Optionally add ingredients or a cooking method for homemade food.
3. Choose **Calculate nutrition**. No calorie or macronutrient entry is required.
4. Review the clearly labeled estimate and its source. Any value can be corrected.
5. Confirm to add the food. The shared meal state updates all daily totals immediately.

Existing meals can be edited through the same review screen. Mock database values and simulated AI results are estimates, not medically verified nutrition information.

## Data and service boundary

- `data/nutritionDatabase.js`: illustrative Pakistani and international food records, with standard serving sizes and per-serving nutrients.
- `data/nutrition.js`: food matching, serving-size scaling, serving multiplication, optional cooking adjustments, and broad fallback estimates.
- `services/api.js`: `nutritionService.estimate()` and `nutritionService.search()` are the only methods the page calls for nutrition lookup.
- `pages/DietPlanner.jsx`: form, review, confirmation, and presentation only.

For production, replace `nutritionService.estimate()` with the backend team's endpoint. Keep the returned shape: `calories`, `protein`, `carbs`, `fat`, `matchedName`, `source`, `isEstimated`, `servingSize`, `servings`, and `note`. The backend should first query its trusted nutrition provider, then call its AI estimation service for unmatched foods or local recipes. Provider errors should reach the page as rejected promises so the user can retry without losing the entered food details.

The current fallback is deterministic sample logic, not a real AI call. The optional cooking details apply simple mock adjustments only. Ingredient-level recipe analysis, medical validation, and allergy checking are not implemented.

## Checks

Run `bunx vitest run src/features/nutrifit/data/nutrition.test.js src/features/nutrifit/data/health.test.js`.

Tests cover the two-serving example (600 kcal, 14 g protein, 80 g carbohydrates, 26 g fat), known-food matching, gram-based serving scaling, simulated AI fallback labeling, cooking adjustments, invalid servings, and daily total updates.
