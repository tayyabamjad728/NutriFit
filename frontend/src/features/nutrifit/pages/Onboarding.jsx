import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Activity, Leaf, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useNutriFit } from '../store';
import { configService } from '../services/api';
import { Button, Field } from '../components/ui';
import { GENDER_OPTIONS, GOAL_OPTIONS, ACTIVITY_OPTIONS, DIET_OPTIONS, COMMON_ALLERGIES } from '../data/options';

const DRAFT_KEY = 'nutrifit_onboarding_draft';
const STEPS = ['About you', 'Your body & goal', 'Lifestyle & food'];
const readDraft = () => { try { return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) || 'null'); } catch { return null; } };
const writeDraft = draft => { try { window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* storage blocked */ } };
const clearDraft = () => { try { window.sessionStorage.removeItem(DRAFT_KEY); } catch { /* storage blocked */ } };

// Shown once, right after sign-up, until the user has filled in their details and goals.
// Three steps with a working Back button. What was typed is kept when going back or forward (and across a refresh).
export default function Onboarding() {
  const { profile, setProfile, setSession } = useNutriFit();
  const navigate = useNavigate();
  const [minAge, setMinAge] = useState(13);
  const draft = typeof window === 'undefined' ? null : readDraft();
  const [step, setStep] = useState(draft?.step ?? 0);
  const [form, setForm] = useState(draft?.form ?? { ...profile, age: '', height: '', weight: '', targetWeight: '', allergies: '', exclusions: '' });
  const [errors, setErrors] = useState({});
  const first = (profile.name || '').split(' ')[0] || 'there';

  useEffect(() => { configService.get().then(c => setMinAge(c.minAge)); }, []);
  useEffect(() => { writeDraft({ step, form }); }, [step, form]);

  // The browser Back/Forward buttons move between onboarding steps instead of leaving the page.
  useEffect(() => {
    window.history.replaceState({ onboardingStep: step }, '');
    const onPop = event => {
      const target = event.state?.onboardingStep;
      if (typeof target === 'number') setStep(target);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = next => {
    window.history.pushState({ onboardingStep: next }, '');
    setStep(next);
    setErrors({});
  };

  const change = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    setErrors(errs => ({ ...errs, [name]: '' }));
  };
  const toggleAllergy = name => setForm(f => {
    const list = String(f.allergies || '').split(',').map(s => s.trim()).filter(Boolean);
    const next = list.some(a => a.toLowerCase() === name.toLowerCase()) ? list.filter(a => a.toLowerCase() !== name.toLowerCase()) : [...list, name];
    return { ...f, allergies: next.join(', ') };
  });
  const hasAllergy = name => String(form.allergies || '').toLowerCase().split(',').map(s => s.trim()).includes(name.toLowerCase());

  const validateStep = () => {
    const errs = {};
    const num = value => (value === '' || value === null || value === undefined ? NaN : Number(value));
    if (step === 0) {
      const age = num(form.age);
      if (!Number.isFinite(age) || !Number.isInteger(age)) errs.age = 'Enter your age in whole years.';
      else if (age < minAge) errs.age = `NutriFit is available from age ${minAge}.`;
      else if (age > 120) errs.age = 'Enter a valid age.';
      const h = num(form.height);
      if (!Number.isFinite(h) || h < 50 || h > 250) errs.height = 'Enter your height between 50 and 250 cm.';
    }
    if (step === 1) {
      const w = num(form.weight), t = num(form.targetWeight);
      if (!Number.isFinite(w) || w < 1 || w > 500) errs.weight = 'Enter your weight between 1 and 500 kg.';
      if (!Number.isFinite(t) || t < 1 || t > 500) errs.targetWeight = 'Enter a target weight between 1 and 500 kg.';
    }
    setErrors(errs);
    return !Object.values(errs).some(Boolean);
  };

  const next = e => {
    e.preventDefault();
    if (!validateStep()) return;
    if (step < STEPS.length - 1) { goTo(step + 1); return; }
    setProfile({
      ...profile, ...form,
      age: Number(form.age), height: Number(form.height), weight: Number(form.weight), targetWeight: Number(form.targetWeight),
      onboarded: true,
    });
    clearDraft();
    toast.success('Your profile is ready. Welcome to NutriFit!');
    navigate({ to: '/' });
  };

  const back = () => {
    if (step > 0) { window.history.back(); return; }
    // first step: the only way "back" is to leave the sign-up; the account stays, and the form is kept for next time
    setSession(null);
    navigate({ to: '/login' });
  };

  const minor = Number(form.age) > 0 && Number(form.age) < 18;

  return <div className="flex min-h-dvh items-start justify-center bg-background px-4 py-10">
    <div className="panel w-full max-w-2xl">
      <div className="mb-6 flex items-center gap-2 text-xl font-bold text-primary"><Activity /> NutriFit.</div>
      <h1 className="text-2xl font-semibold">Welcome, {first}! <Leaf className="inline size-5 text-primary" /></h1>
      <p className="mb-5 mt-2 text-sm leading-6 text-muted-foreground">Tell us a little about you so NutriFit can set up your dashboard, calculate your BMI and track your goals. You can change all of this later in your profile.</p>
      <ol className="stepper" aria-label="Onboarding progress">
        {STEPS.map((label, i) => <li key={label} className={i === step ? 'current' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}><span className="stepper-dot">{i < step ? <Check size={13} /> : i + 1}</span><span className="stepper-label">{label}</span></li>)}
      </ol>
      <form onSubmit={next} noValidate>
        <div className="form-grid">
          {step === 0 && <>
            <Field label="Age" name="age" type="number" min={minAge} max={120} step={1} value={form.age} onChange={change} required error={errors.age} hint={`You must be ${minAge} or older to use NutriFit.`} />
            <Field label="Gender" name="gender" options={GENDER_OPTIONS} value={form.gender} onChange={change} />
            <Field label="Height (cm)" name="height" type="number" min={50} max={250} step="any" value={form.height} onChange={change} required error={errors.height} />
          </>}
          {step === 1 && <>
            <Field label="Current weight (kg)" name="weight" type="number" min={1} max={500} step="any" value={form.weight} onChange={change} required error={errors.weight} />
            <Field label="Target weight (kg)" name="targetWeight" type="number" min={1} max={500} step="any" value={form.targetWeight} onChange={change} required error={errors.targetWeight} />
            <Field label="Fitness goal" name="goal" value={form.goal} onChange={change} options={GOAL_OPTIONS} full />
            {minor && <p className="field full field-hint" role="note">Because you are under 18, your plans focus on balanced eating and healthy growth. NutriFit will not suggest a calorie deficit or fast weight loss.</p>}
          </>}
          {step === 2 && <>
            <Field label="Activity level" name="activity" value={form.activity} onChange={change} options={ACTIVITY_OPTIONS} />
            <Field label="Dietary preference" name="diet" value={form.diet} onChange={change} options={DIET_OPTIONS} />
            <div className="field full"><span className="field-label">Food allergies (optional)</span>
              <div className="chip-row">{COMMON_ALLERGIES.map(a => <button type="button" key={a} className={`chip ${hasAllergy(a) ? 'on' : ''}`} aria-pressed={hasAllergy(a)} onClick={() => toggleAllergy(a)}>{a}</button>)}</div>
            </div>
            <Field label="Foods to avoid (optional)" name="exclusions" value={form.exclusions || ''} onChange={change} placeholder="e.g., mushrooms, brinjal" full hint="Separate items with commas." />
            <Field label="Health concerns (optional)" name="concerns" type="textarea" value={form.concerns} onChange={change} full />
          </>}
        </div>
        <div className="form-actions">
          <Button type="button" variant="outline" onClick={back}><ArrowLeft /> {step === 0 ? 'Back to login' : 'Back'}</Button>
          <Button type="submit">{step < STEPS.length - 1 ? <>Next <ArrowRight /></> : 'Save and go to my dashboard'}</Button>
        </div>
      </form>
    </div>
  </div>;
}
