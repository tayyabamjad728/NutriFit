// Strict ingredient rules. Allergies, exclusions and diet type are checked in code after the AI answers,
// because a prompt alone can never guarantee that an excluded ingredient is absent.
const ALLERGENS = {
  peanuts: ['peanut', 'groundnut', 'arachis'],
  'tree nuts': ['almond', 'cashew', 'walnut', 'pistachio', 'hazelnut', 'pecan', 'badam', 'macadamia', 'tree nut'],
  dairy: ['milk', 'cheese', 'yogurt', 'yoghurt', 'dahi', 'curd', 'butter', 'ghee', 'cream', 'paneer', 'whey', 'lassi', 'khoya', 'ice cream', 'raita', 'casein'],
  eggs: ['egg', 'omelet', 'omelette', 'mayonnaise', 'mayo'],
  seafood: ['fish', 'prawn', 'shrimp', 'crab', 'lobster', 'salmon', 'tuna', 'sardine', 'squid', 'oyster', 'seafood', 'mussel', 'clam', 'cod', 'tilapia', 'rohu'],
  gluten: ['wheat', 'roti', 'chapati', 'chapatti', 'naan', 'bread', 'pasta', 'flour', 'atta', 'maida', 'barley', 'rye', 'semolina', 'suji', 'paratha', 'couscous', 'noodle', 'bulgur', 'seitan', 'cracker', 'oats'],
  soy: ['soy', 'tofu', 'tempeh', 'edamame', 'miso', 'soya'],
};
const MEAT = ['chicken', 'beef', 'mutton', 'lamb', 'goat', 'pork', 'bacon', 'ham', 'turkey', 'duck', 'meat', 'sausage', 'kebab', 'keema', 'mince', 'gosht', 'liver', 'steak'];
const SEAFOOD = ALLERGENS.seafood;

export const DIETS = ['Non-Vegetarian', 'Vegetarian', 'Vegan', 'Eggetarian', 'Pescatarian', 'Other'];

// plant-based foods whose names contain a dairy word; they must not trigger dairy/vegan rules
const NOT_DAIRY = ['peanut butter', 'almond butter', 'nut butter', 'cashew butter', 'cocoa butter', 'shea butter', 'coconut milk', 'almond milk', 'soy milk', 'soya milk', 'oat milk', 'rice milk', 'coconut cream', 'coconut yogurt', 'coconut yoghurt', 'soy yogurt', 'vegan butter', 'vegan cheese', 'plant based milk', 'plant milk', 'butter bean', 'butter beans'];
const DAIRY_WORDS = new Set(ALLERGENS.dairy);
const words = text => String(text || '').toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const containsTerm = (haystack, term) => {
  let text = words(haystack);
  if (DAIRY_WORDS.has(term)) for (const safe of NOT_DAIRY) text = text.split(safe).join(' ');
  return ` ${text} `.includes(` ${words(term)} `) || ` ${text} `.includes(` ${words(term)}s `);
};

// -> list of forbidden terms for this user, each with the reason shown on a violation
export function forbiddenTerms({ diet, allergies = [], exclusions = '', dietOther = '' }) {
  const terms = [];
  const add = (list, reason) => list.forEach(term => terms.push({ term, reason }));
  for (const a of allergies) {
    const key = words(a);
    const known = Object.entries(ALLERGENS).find(([name]) => key === name || key === name.replace(/s$/, '') || key.includes(name.replace(/s$/, '')));
    if (known) add([...known[1], known[0].replace(/s$/, '')], `${a} allergy`); else if (key) add([key], `${a} allergy`);
  }
  String(exclusions).split(/[,;\n]+/).map(words).filter(w => w.length > 1).forEach(w => terms.push({ term: w, reason: `excluded ingredient “${w}”` }));
  if (diet === 'Vegetarian' || diet === 'Eggetarian') { add(MEAT, `${diet} diet`); add(SEAFOOD, `${diet} diet`); }
  if (diet === 'Eggetarian') { /* eggs allowed */ }
  if (diet === 'Vegetarian') add(ALLERGENS.eggs, 'Vegetarian diet');
  if (diet === 'Vegan') { add(MEAT, 'Vegan diet'); add(SEAFOOD, 'Vegan diet'); add(ALLERGENS.eggs, 'Vegan diet'); add(ALLERGENS.dairy, 'Vegan diet'); add(['honey', 'gelatin'], 'Vegan diet'); }
  if (diet === 'Pescatarian') add(MEAT, 'Pescatarian diet');
  return terms;
}

// meals: [{ name, ingredients:[{item}], alternatives:[{name}] }] -> array of human-readable violations
export function findViolations(meals, rules) {
  const found = [];
  for (const meal of meals) {
    const texts = [meal.name, ...(meal.ingredients || []).map(i => i.item), ...(meal.alternatives || []).map(a => a.name)];
    for (const text of texts) {
      for (const { term, reason } of rules) {
        if (containsTerm(text, term)) found.push(`“${text}” in ${meal.type} conflicts with ${reason}`);
      }
    }
  }
  return [...new Set(found)];
}
