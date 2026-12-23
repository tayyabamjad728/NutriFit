import { useEffect, useRef, useState } from 'react';
import { Plus, Sparkles, Pencil, Trash2, Search, Flame, Beef, Wheat, Droplets, LoaderCircle, ArrowLeft, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@tanstack/react-router';
import { useNutriFit } from '../store';
import { todayISO } from '../data/dates';
import MealCategoryIcon from '../components/MealCategoryIcon';
import { nutritionTotals } from '../data/health';
import { nutritionService, dietPlanService } from '../services/api';
import { useNutritionTargets } from '../hooks';
import { validateFoodName } from '../data/validators';
import { PLANNER_GOALS, PLANNER_DIETS, COMMON_ALLERGIES, profileGoalToPlanner, profileDietToPlanner } from '../data/options';
import { PageHeading, Panel, StatCard, Button, Modal, Field, EmptyState, Progress } from '../components/ui';

const categories = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const blankFood = { name: '', category: 'Breakfast', servingSize: '1 medium piece', servings: '1' };
const splitList = text => String(text || '').split(',').map(s => s.trim()).filter(Boolean);

export default function DietPlanner() {
  const { meals, setMeals, profile } = useNutriFit();
  const { targets, loading: targetsLoading } = useNutritionTargets(profile);
  const [date, setDate] = useState(todayISO());
  const [query, setQuery] = useState('');
  const [foodResults, setFoodResults] = useState([]);
  const [foodSearchError, setFoodSearchError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | meal id
  const [form, setForm] = useState(blankFood);
  const [estimate, setEstimate] = useState(null);       // nutrition for the CURRENT form values, from the server
  const [estimateError, setEstimateError] = useState({ field: '', message: '' });
  const [calculating, setCalculating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [remove, setRemove] = useState(null);
  const requestId = useRef(0);

  const today = meals.filter(meal => meal.date === date);
  const totals = nutritionTotals(today);

  // ---- food library search ----
  useEffect(() => {
    let active = true;
    if (!query.trim()) { setFoodResults([]); setFoodSearchError(''); return undefined; }
    nutritionService.search(query).then(results => { if (active) { setFoodResults(results); setFoodSearchError(''); } })
      .catch(() => { if (active) { setFoodResults([]); setFoodSearchError('Food lookup is unavailable right now. Please try again.'); } });
    return () => { active = false; };
  }, [query]);

  // ---- live nutrition for the Add/Edit food form: recalculated whenever name, serving or quantity change ----
  useEffect(() => {
    if (!editing) return undefined;
    const id = ++requestId.current;
    const nameProblem = validateFoodName(form.name);
    const servings = Number(form.servings);
    if (nameProblem) { setEstimate(null); setEstimateError({ field: form.name ? 'name' : '', message: form.name ? nameProblem : '' }); setCalculating(false); return undefined; }
    if (!form.servingSize.trim() || !(servings > 0)) { setEstimate(null); setEstimateError({ field: 'servings', message: servings > 0 ? '' : 'Enter a number of servings greater than 0.' }); return undefined; }
    setCalculating(true);
    const timer = setTimeout(() => {
      nutritionService.estimate({ name: form.name, servingSize: form.servingSize, servings })
        .then(result => { if (id === requestId.current) { setEstimate(result); setEstimateError({ field: '', message: '' }); } })
        .catch(err => {
          if (id !== requestId.current) return;
          setEstimate(null);
          setEstimateError({ field: err.code === 'FOOD_NOT_FOUND' ? 'name' : err.status === 400 ? 'servingSize' : '', message: err.message });
        })
        .finally(() => { if (id === requestId.current) setCalculating(false); });
    }, 350);
    return () => clearTimeout(timer);
  }, [editing, form.name, form.servingSize, form.servings]);

  const changeFood = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const closeEditor = () => { requestId.current++; setEditing(null); setEstimate(null); setEstimateError({ field: '', message: '' }); setCalculating(false); setSaving(false); };
  const openMeal = (meal = null, category = 'Breakfast') => {
    setEstimate(null); setEstimateError({ field: '', message: '' });
    setForm(meal ? { name: meal.matchedName || meal.name, category: meal.category, servingSize: meal.servingSize || '1 medium piece', servings: String(meal.servings || 1) } : { ...blankFood, category });
    setEditing(meal?.id || 'new');
  };
  const openLibraryFood = food => { setForm({ ...blankFood, name: food.name, servingSize: food.servingSize, category: 'Snacks' }); setEstimate(null); setEstimateError({ field: '', message: '' }); setEditing('new'); };

  const save = event => {
    event.preventDefault();
    if (!estimate || calculating || saving) return; // only nutrition returned by the server for these exact values can be saved
    setSaving(true);
    const item = {
      id: editing === 'new' ? crypto.randomUUID() : editing,
      category: form.category, name: estimate.matchedName || form.name.trim(), date,
      servingSize: form.servingSize, servings: Number(form.servings), quantity: `${form.servings} × ${form.servingSize}`,
      calories: estimate.calories, protein: estimate.protein, carbs: estimate.carbs, fat: estimate.fat,
      nutritionSource: estimate.source, matchedName: estimate.matchedName, isEstimated: Boolean(estimate.isEstimated), note: estimate.note,
    };
    setMeals(items => (editing === 'new' ? [...items, item] : items.map(meal => (meal.id === editing ? item : meal))));
    toast.success(editing === 'new' ? 'Food added. Daily totals updated.' : 'Food updated. Daily totals updated.');
    closeEditor();
  };

  const targetCards = [
    ['Daily calories', totals.calories, 'kcal', Flame, targets?.calories, 'amber'],
    ['Protein', totals.protein, 'g', Beef, targets?.protein, ''],
    ['Carbohydrates', totals.carbs, 'g', Wheat, targets?.carbs, 'amber'],
    ['Fat', totals.fat, 'g', Droplets, targets?.fat, 'violet'],
  ];

  return <>
    <PageHeading title="Diet planner" subtitle="Plan your meals and keep track of what you eat.">
      <input aria-label="Meal plan date" type="date" className="text-input max-w-40" value={date} onChange={event => event.target.value && setDate(event.target.value)} />
      <Link to="/ai-meal-planner" className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"><Sparkles size={16}/> AI meal plan</Link>
      <Button onClick={() => openMeal()}><Plus /> Add meal</Button>
    </PageHeading>

    {!targetsLoading && !targets && <p className="inline-note" role="note"><Info size={15} /> Add your age, height and weight in your <Link to="/profile" className="text-primary underline">profile</Link> to see personalised daily targets.</p>}
    <div className="stats-grid">{targetCards.map(([label, value, unit, icon, target, tone]) => <StatCard key={label} label={label} value={value} unit={unit} icon={icon} trend={target ? `${Math.max(0, Math.round(target - value))} ${unit} left of ${target} ${unit} target` : 'Target needs your profile details'} tone={tone}>{target ? <Progress value={value} max={target} tone={tone} /> : null}</StatCard>)}</div>

    <div className="mb-6">
      <div className="relative max-w-md"><Search className="absolute left-3 top-3 text-muted-foreground" size={17} /><input className="text-input pl-10" aria-label="Search foods" placeholder="Search foods or your meals…" value={query} onChange={event => setQuery(event.target.value)} /></div>
      {query && <Panel className="mt-3" title="Food library" subtitle="Choose a food to add it to your meal">
        {foodResults.map(food => <div key={food.name} className="flex items-center justify-between gap-3 border-t py-3"><div><strong className="text-sm">{food.name}</strong><p className="mt-1 text-xs text-muted-foreground">Select to choose its serving size.</p></div><Button variant="secondary" size="sm" onClick={() => openLibraryFood(food)}><Plus /> Add</Button></div>)}
        {foodSearchError && <p className="field-error" role="alert">{foodSearchError}</p>}
        {!foodSearchError && foodResults.length === 0 && <EmptyState>No match in the food library. Use “Add meal” to look up any other food by name.</EmptyState>}
      </Panel>}
    </div>

    <div className="two-col">{categories.map(category => <Panel key={category} title={category} action={<Button variant="ghost" size="icon" title={`Add ${category.toLowerCase()}`} aria-label={`Add ${category.toLowerCase()}`} onClick={() => openMeal(null, category)}><Plus /></Button>}>
      {today.filter(meal => meal.category === category && meal.name.toLowerCase().includes(query.toLowerCase())).map(meal => <div className="food-item" key={meal.id}>
        <MealCategoryIcon category={meal.category} />
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3>{meal.name}</h3>{meal.isEstimated && <span className="pill">Estimated</span>}{meal.nutritionSource === 'AI diet plan' && <span className="pill">AI plan</span>}</div><p>{meal.quantity} · <strong className="text-foreground">{meal.calories} kcal</strong></p><p>P {meal.protein} g <span className="mx-1">·</span> C {meal.carbs} g <span className="mx-1">·</span> F {meal.fat} g</p></div>
        <div className="flex flex-col"><Button variant="ghost" size="icon" title={`Edit ${meal.name}`} aria-label={`Edit ${meal.name}`} onClick={() => openMeal(meal)}><Pencil /></Button><Button variant="ghost" size="icon" title={`Delete ${meal.name}`} aria-label={`Delete ${meal.name}`} onClick={() => setRemove(meal)}><Trash2 className="text-muted-foreground" /></Button></div>
      </div>)}
      {!today.some(meal => meal.category === category && meal.name.toLowerCase().includes(query.toLowerCase())) && <EmptyState>No meals here yet.</EmptyState>}
    </Panel>)}</div>

    <Modal open={Boolean(editing)} onClose={closeEditor} title={editing === 'new' ? 'Add food' : 'Edit food'} description="Nutrition is looked up from a real food database and updates as you change the amount.">
      <form onSubmit={save} noValidate>
        <div className="form-grid">
          <Field label="Food name" name="name" value={form.name} onChange={changeFood} placeholder="e.g., Chicken breast" required full error={estimateError.field === 'name' ? estimateError.message : ''} />
          <Field label="Serving size" name="servingSize" value={form.servingSize} onChange={changeFood} placeholder="e.g., 1 medium piece, 1 cup or 100 g" required full error={estimateError.field === 'servingSize' ? estimateError.message : ''} />
          <Field label="Number of servings" name="servings" type="number" value={form.servings} onChange={changeFood} min={0.25} max={20} step={0.25} required error={estimateError.field === 'servings' ? estimateError.message : ''} />
          <Field label="Meal category" name="category" value={form.category} onChange={changeFood} options={categories} />
        </div>
        {estimateError.message && !estimateError.field && <p className="field-error mt-3" role="alert">{estimateError.message}</p>}
        <div className="min-h-5" aria-live="polite">
          {calculating && <p className="nutrition-note"><LoaderCircle size={14} className="mr-2 inline animate-spin" />Checking food…</p>}
          {!calculating && estimate && <p className="nutrition-note">Food recognised. Nutrition will be calculated automatically when you add it.</p>}
        </div>
        <div className="form-actions"><Button variant="outline" type="button" onClick={closeEditor}>Cancel</Button><Button type="submit" disabled={!estimate || calculating || saving}><Plus /> {editing === 'new' ? 'Add food' : 'Save changes'}</Button></div>
      </form>
    </Modal>

    <Modal open={Boolean(remove)} onClose={() => setRemove(null)} title="Delete this meal?" description={`Remove ${remove?.name || 'this meal'} from your plan?`}><div className="form-actions"><Button variant="outline" onClick={() => setRemove(null)}>Cancel</Button><Button variant="destructive" onClick={() => { setMeals(items => items.filter(meal => meal.id !== remove?.id)); setRemove(null); toast.success('Meal deleted. Daily totals updated.'); }}>Delete meal</Button></div></Modal>
  </>;
}

