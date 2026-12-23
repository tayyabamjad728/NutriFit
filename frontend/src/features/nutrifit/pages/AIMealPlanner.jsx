import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Sparkles, LoaderCircle, Plus, Info, X } from 'lucide-react';
import { toast } from 'sonner';
import { useNutriFit } from '../store';
import { todayISO } from '../data/dates';
import { dietPlanService } from '../services/api';
import { PLANNER_GOALS, PLANNER_DIETS, COMMON_ALLERGIES, profileGoalToPlanner, profileDietToPlanner } from '../data/options';
import { PageHeading, Panel, Button, Field } from '../components/ui';

const splitList = value => String(value || '').split(',').map(v => v.trim()).filter(Boolean);
const validList = value => {
  const items = splitList(value);
  if (!items.length) return true;
  return items.every(item => item.length <= 60 && /^[\p{L}\p{N}][\p{L}\p{N} '\u2019-]*(?: [\p{L}\p{N} '\u2019-]+)*$/u.test(item));
};
const uniqueList = values => [...new Map(values.map(v => [v.trim().toLocaleLowerCase(), v.trim()])).values()];

export default function AIMealPlanner() {
  const { profile, meals, setMeals } = useNutriFit();
  const date = todayISO();
  const [prefs, setPrefs] = useState(() => ({ goal: profileGoalToPlanner(profile.goal), diet: profileDietToPlanner(profile.diet), dietOther: '', allergies: splitList(profile.allergies), otherAllergy: '', exclusions: profile.exclusions || '', budget: 'Moderate', foodPreferences: '' }));
  const [result, setResult] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [latestLoading, setLatestLoading] = useState(true);

  useEffect(() => {
    let active = true;
    dietPlanService.latest(date).then(({ plan }) => { if (active && plan) setResult({ id: plan.id, inputs: plan.inputs, plan: plan.plan }); }).catch(() => {}).finally(() => { if (active) setLatestLoading(false); });
    return () => { active = false; };
  }, [date]);

  const set = (name, value) => setPrefs(current => ({ ...current, [name]: value }));
  const toggleAllergy = name => setPrefs(current => ({ ...current, allergies: current.allergies.some(a => a.toLowerCase() === name.toLowerCase()) ? current.allergies.filter(a => a.toLowerCase() !== name.toLowerCase()) : [...current.allergies, name] }));
  const customAllergies = splitList(prefs.otherAllergy);
  const allergyInputValid = validList(prefs.otherAllergy);
  const exclusionsValid = validList(prefs.exclusions);
  const preferenceValid = validList(prefs.foodPreferences);
  const canGenerate = allergyInputValid && exclusionsValid && preferenceValid && !generating && (prefs.diet !== 'Other' || prefs.dietOther.trim());

  const generate = async event => {
    event.preventDefault();
    setError('');
    if (!allergyInputValid || !exclusionsValid || !preferenceValid) { setError('Please remove special characters from allergies, foods to avoid, and food preferences. Use commas to separate items.'); return; }
    setGenerating(true);
    try {
      const allergies = uniqueList([...prefs.allergies, ...customAllergies]);
      const data = await dietPlanService.generate({ date, goal: prefs.goal, diet: prefs.diet, dietOther: prefs.dietOther, allergies, exclusions: uniqueList(splitList(prefs.exclusions)).join(', '), budget: prefs.budget, foodPreferences: prefs.foodPreferences.trim() });
      setResult({ id: data.id, inputs: data.inputs, plan: data.plan });
      toast.success('Your AI meal plan is ready.');
    } catch (err) {
      setError(err.message || 'The plan could not be generated. Please try again.');
    } finally { setGenerating(false); }
  };

  const addToDay = () => {
    if (!result) return;
    const tag = `plan:${result.id}`;
    if (meals.some(meal => meal.date === date && meal.note === tag)) { toast.info('This plan is already in your day.'); return; }
    const items = result.plan.meals.map(m => ({ id: crypto.randomUUID(), category: m.type, name: m.name, date, servingSize: m.servingSize, servings: 1, quantity: `1 × ${m.servingSize}`, calories: Math.round(m.calories), protein: m.protein, carbs: m.carbs, fat: m.fat, nutritionSource: 'AI diet plan', isEstimated: true, note: tag }));
    setMeals(current => [...current, ...items]);
    toast.success('Plan added to your day.');
  };

  return <>
    <PageHeading title="AI Meal Planner" subtitle="Build a personalised daily meal plan around your goals, allergies and food preferences.">
      <Link to="/diet-planner" className="button button-outline"><ArrowLeft size={16}/> Back to Diet Planner</Link>
    </PageHeading>
    <form onSubmit={generate} className="space-y-5" noValidate>
      <Panel title="Your nutrition goal" subtitle="Choose the goal and dietary pattern for this plan.">
        <div className="form-grid">
          <Field label="Fitness goal" name="goal" value={prefs.goal} onChange={e => set('goal', e.target.value)} options={PLANNER_GOALS}/>
          <Field label="Dietary preference" name="diet" value={prefs.diet} onChange={e => set('diet', e.target.value)} options={PLANNER_DIETS}/>
          {prefs.diet === 'Other' && <Field full label="Describe your diet" name="dietOther" value={prefs.dietOther} onChange={e => set('dietOther', e.target.value)} placeholder="e.g. halal, low-carb"/>}
        </div>
      </Panel>
      <Panel title="Allergies and foods to avoid" subtitle="These restrictions are treated as strict exclusions in the generated plan.">
        <div className="field">
          <span className="field-label">Common allergies</span>
          <div className="chip-row">{COMMON_ALLERGIES.map(item => <button type="button" key={item} className={`chip ${prefs.allergies.includes(item) ? 'on' : ''}`} aria-pressed={prefs.allergies.includes(item)} onClick={() => toggleAllergy(item)}>{item}</button>)}</div>
        </div>
        <div className="form-grid mt-5">
          <Field full label="Other allergies" name="otherAllergy" value={prefs.otherAllergy} onChange={e => set('otherAllergy', e.target.value)} placeholder="e.g. sesame, mustard, shellfish" error={!allergyInputValid ? 'Use letters, numbers, spaces, apostrophes or hyphens. Separate items with commas.' : ''}/>
          <Field full label="Foods to avoid" name="exclusions" value={prefs.exclusions} onChange={e => set('exclusions', e.target.value)} placeholder="e.g. mushrooms, brinjal, mutton" error={!exclusionsValid ? 'Use valid food names separated by commas. Special characters are not allowed.' : ''}/>
        </div>
        <p className="inline-note mt-4"><Info size={15}/> You can enter multiple items separated by commas. Duplicate entries are removed automatically.</p>
      </Panel>
      <Panel title="Budget and food preferences" subtitle="Help the AI suggest practical meals you are more likely to enjoy.">
        <div className="form-grid">
          <Field label="Budget" name="budget" value={prefs.budget} onChange={e => set('budget', e.target.value)} options={['Low', 'Moderate', 'Flexible']}/>
          <Field label="Food preferences" name="foodPreferences" value={prefs.foodPreferences} onChange={e => set('foodPreferences', e.target.value)} placeholder="e.g. likes daal, mild spice" error={!preferenceValid ? 'Use normal words and commas; special characters are not allowed.' : ''}/>
        </div>
      </Panel>
      {Number(profile.age) > 0 && Number(profile.age) < 18 && <p className="inline-note"><Info size={15}/> As you are under 18, plans focus on balanced eating and healthy growth, not calorie deficits.</p>}
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-3"><Button type="submit" disabled={!canGenerate}>{generating ? <><LoaderCircle className="animate-spin"/> Creating your plan…</> : <><Sparkles/> {result ? 'Generate a new plan' : 'Generate meal plan'}</>}</Button>{latestLoading && <span className="text-sm text-muted-foreground">Checking for your latest plan…</span>}</div>
    </form>
    {result && <Panel className="mt-7" title="Your generated meal plan" subtitle={`${result.plan.goal} · AI-generated general wellness guidance`}>
      <p className="text-sm leading-6">{result.plan.summary}</p>
      <div className="macro-grid mt-4">{[['Calories', result.plan.totals.calories, result.plan.targets.calories, 'kcal'], ['Protein', result.plan.totals.protein, result.plan.targets.protein, 'g'], ['Carbs', result.plan.totals.carbs, result.plan.targets.carbs, 'g'], ['Fat', result.plan.totals.fat, result.plan.targets.fat, 'g']].map(([label, value, target, unit]) => <div key={label}><strong>{Math.round(value)} {unit}</strong><span>{label} · target {target}</span></div>)}</div>
      {result.plan.meals.map((meal, index) => <article className="border-b py-4" key={`${meal.type}-${index}`}><span className="pill">{meal.type}</span><h3 className="mt-2 text-sm font-semibold">{meal.name}</h3><p className="mt-1 text-xs text-muted-foreground">{meal.servingSize} · {Math.round(meal.calories)} kcal · P {meal.protein} g · C {meal.carbs} g · F {meal.fat} g</p><ul className="mt-2 list-disc pl-5 text-xs leading-6">{meal.ingredients.map(ingredient => <li key={`${ingredient.item}-${ingredient.quantity}`}>{ingredient.quantity} {ingredient.item}</li>)}</ul>{meal.instructions && <p className="mt-2 text-xs leading-6 text-muted-foreground">{meal.instructions}</p>}{meal.alternatives?.length > 0 && <p className="mt-2 text-xs"><strong>Alternatives:</strong> {meal.alternatives.map(item => item.name).join(' · ')}</p>}</article>)}
      <h3 className="mt-5 text-sm font-semibold">Why this plan fits you</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{result.plan.whyItMatches}</p>
      <h3 className="mt-4 text-sm font-semibold">Nutrition guidance</h3><ul className="mt-1 list-disc pl-5 text-sm leading-6 text-muted-foreground">{result.plan.guidance.map((item, index) => <li key={index}>{item}</li>)}</ul>
      <div className="form-actions"><Button onClick={addToDay}><Plus/> Add this plan to my day</Button></div>
    </Panel>}
  </>;
}
