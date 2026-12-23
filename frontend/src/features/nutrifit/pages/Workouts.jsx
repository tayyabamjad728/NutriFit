import { todayISO } from '../data/dates';
import { useEffect, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Clock, Dumbbell, Flame, Pause, Play, RotateCcw, Search, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { workoutCategories } from '@/data/workouts';
import { workoutService, workoutProgressService } from '../services/api';
import { DEFAULT_WORKOUT_FILTERS, durationOptions, filterWorkouts } from '../data/workoutFilters';
import { useNutriFit } from '../store';
import { Button, EmptyState, Modal, PageHeading, Progress, StatCard } from '../components/ui';

const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const formatDose = value => /\b(?:sec|min)\b/i.test(String(value)) ? value : `${value} reps`;
const applyWorkoutImageFallback = event => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = '/images/workouts/workout-fallback.svg';
};

export default function Workouts() {
  const { completedWorkouts, setCompletedWorkouts, setGoals } = useNutriFit();
  const weekStart = todayISO(new Date(Date.now() - 6 * 86400000));
  const weekDone = completedWorkouts.filter(workout => workout.date >= weekStart);
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState({ ...DEFAULT_WORKOUT_FILTERS });
  const [selected, setSelected] = useState(null);
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState([]);
  const [currentExercise, setCurrentExercise] = useState(0);
  const [finished, setFinished] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [progressReady, setProgressReady] = useState(false);

  useEffect(() => {
    let currentRequest = true;

    workoutService.getAll()
      .then(items => {
        if (currentRequest) setWorkouts(items);
      })
      .catch(() => {
        if (currentRequest) setLoadError('Workouts could not be loaded. Please try again.');
      })
      .finally(() => {
        if (currentRequest) setLoading(false);
      });

    return () => { currentRequest = false; };
  }, []);

  useEffect(() => {
    if (!active || paused || finished) return;
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [active, paused, finished]);

  const updateFilter = (name, value) => {
    setFilters(current => ({ ...current, [name]: value }));
  };

  const clearFilters = () => setFilters({ ...DEFAULT_WORKOUT_FILTERS });

  const open = workout => {
    setSelected(workout);
    setActive(false);
    setPaused(false);
    setSeconds(0);
    setDone([]);
    setCurrentExercise(0);
    setFinished(false);
    setProgressReady(false);
    // bring back the steps already ticked today, so a refresh never loses progress
    const alreadyFinishedToday = completedWorkouts.some(item => item.workoutId === workout.id && item.date === todayISO());
    if (alreadyFinishedToday) { setProgressReady(true); return; }
    workoutProgressService.list(todayISO()).then(rows => {
      const saved = rows.find(row => row.workoutId === workout.id);
      if (saved) {
        const steps = saved.completedSteps.filter(index => index < workout.exercises.length);
        setDone(steps);
        setSeconds(saved.elapsedSeconds || 0);
        setCurrentExercise(Math.min(steps.length, workout.exercises.length - 1));
      }
    }).catch(() => toast.error('Could not load your saved workout progress.')).finally(() => setProgressReady(true));
  };

  // every change to the ticked steps is saved on the server
  useEffect(() => {
    if (!selected || !progressReady || finished) return;
    workoutProgressService.save(selected.id, { date: todayISO(), completedSteps: done, elapsedSeconds: seconds })
      .catch(() => toast.error('Could not save your progress. Check your connection.'));
    // seconds is intentionally not a dependency: elapsed time is saved together with the next step change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, selected, progressReady]);

  const close = () => {
    if (active && !finished) {
      setConfirmEnd(true);
      return;
    }
    setSelected(null);
  };

  const toggleExercise = index => {
    setDone(current => current.includes(index) ? current.filter(item => item !== index) : [...current, index]);
  };

  const completeAndNext = () => {
    if (!selected) return;
    setDone(current => current.includes(currentExercise) ? current : [...current, currentExercise]);
    setCurrentExercise(current => Math.min(current + 1, selected.exercises.length - 1));
  };

  const finish = () => {
    if (!selected) return;
    // a workout counts as completed only when EVERY step is ticked (never because of elapsed time)
    const total = selected.exercises.length;
    const doneSteps = new Set(done.filter(index => index >= 0 && index < total));
    if (doneSteps.size < total) {
      toast.error(`Complete all ${total} steps first. You have done ${doneSteps.size}.`);
      return;
    }
    setFinished(true);
    setActive(false);
    setCompletedWorkouts(current => [...current, {
      id: crypto.randomUUID(),
      workoutId: selected.id,
      name: selected.name,
      duration: seconds,
      calories: selected.calories,
      date: todayISO(),
    }]);
    setGoals(current => current.map((value, index) => index === 3 ? true : value));
    toast.success('Workout completed. Great job!');
  };

  const filtered = filterWorkouts(workouts, filters);
  const equipmentOptions = [...new Set(workouts.map(workout => workout.equipment))].sort();
  const hasFilters = Object.entries(filters).some(([key, value]) => value !== DEFAULT_WORKOUT_FILTERS[key]);

  return <>
    <PageHeading title="Workouts" subtitle="Choose a workout that suits you and go at your own pace." />

    <div className="stats-grid">
      <StatCard label="Available workouts" value={workouts.length} icon={Dumbbell} trend="Something for every fitness level" />
      <StatCard label="Completed workouts" value={completedWorkouts.length} icon={CheckCircle2} trend={`${weekDone.length} completed in the last 7 days`} />
      <StatCard label="Workout time" value={Math.floor(completedWorkouts.reduce((total, workout) => total + workout.duration, 0) / 60)} unit="min" icon={Clock} trend="Your total active workout time" tone="violet" />
      <StatCard label="Weekly progress" value={`${Math.min(100, Math.round(weekDone.length / 5 * 100))}%`} icon={Trophy} trend="Goal: 5 workouts this week" tone="amber" />
    </div>

    <div className="filter-bar" aria-label="Workout categories">
      {['All workouts', ...workoutCategories].map(category => <Button
        key={category}
        size="sm"
        variant={filters.category === category ? 'default' : 'outline'}
        aria-pressed={filters.category === category}
        onClick={() => updateFilter('category', category)}
      >{category}</Button>)}
    </div>

    <div className="filter-bar">
      <div className="relative workout-search">
        <Search size={15} className="absolute left-3 top-3 text-muted-foreground" />
        <input className="text-input pl-9" aria-label="Search workouts" placeholder="Search by workout name" value={filters.query} onChange={event => updateFilter('query', event.target.value)} />
      </div>
      <select className="text-input filter-select" aria-label="Filter by difficulty" value={filters.difficulty} onChange={event => updateFilter('difficulty', event.target.value)}>
        {['All difficulties', 'Beginner', 'Intermediate', 'Advanced'].map(option => <option key={option}>{option}</option>)}
      </select>
      <select className="text-input filter-select" aria-label="Filter by duration" value={filters.duration} onChange={event => updateFilter('duration', event.target.value)}>
        {durationOptions.map(option => <option key={option}>{option}</option>)}
      </select>
      <select className="text-input filter-select" aria-label="Filter by equipment" value={filters.equipment} onChange={event => updateFilter('equipment', event.target.value)}>
        {['All equipment', ...equipmentOptions].map(option => <option key={option}>{option}</option>)}
      </select>
      <Button variant="ghost" size="sm" onClick={clearFilters} disabled={!hasFilters}><RotateCcw /> Clear all filters</Button>
    </div>

    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
      <p role="status">{filtered.length} of {workouts.length} workouts found</p>
      <p>Calories burned are approximate and vary between individuals.</p>
    </div>

    <div className="three-col">
      {filtered.map(workout => <article className="panel exercise-card" key={workout.id}>
        <img src={workout.image} alt={workout.name} loading="lazy" width={1664} height={1008} onError={applyWorkoutImageFallback} />
        <div className="exercise-body">
          <div className="flex items-center justify-between gap-2">
            <span className="pill">{workout.category}</span>
            <span className="text-[11px] text-muted-foreground">{workout.difficulty}</span>
          </div>
          <h3>{workout.name}</h3>
          <p>{workout.description}</p>
          <div className="exercise-meta">
            <span className="flex items-center gap-1"><Clock size={13} />{workout.duration} min</span>
            <span className="flex items-center gap-1" title="Approximate calories burned"><Flame size={13} />≈ {workout.calories} kcal</span>
          </div>
          <Button className="w-full" onClick={() => open(workout)} aria-label={`View details for ${workout.name}`}><Play /> View details</Button>
        </div>
      </article>)}
    </div>

    {loading && <EmptyState>Loading workouts…</EmptyState>}
    {loadError && <EmptyState>{loadError}</EmptyState>}
    {!loading && !loadError && !filtered.length && <EmptyState>No workouts match your filters. <Button variant="link" onClick={clearFilters}>Clear all filters</Button></EmptyState>}

    <Modal open={Boolean(selected)} onClose={close} title={finished ? 'You did it!' : selected?.name || 'Workout'} description={finished ? 'One more step toward a stronger you.' : 'Move at your own pace. Stop if you feel pain.'}>
      {selected && <>
        {finished ? <div className="py-5 text-center">
          <Trophy size={52} className="mx-auto text-warning" />
          <h3 className="mt-5 text-xl font-semibold">Workout complete</h3>
          <p className="mt-2 text-sm text-muted-foreground">{selected.name}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-8">
            <div><strong>{formatTime(seconds)}</strong><p className="text-xs text-muted-foreground">Elapsed time</p></div>
            <div><strong>{done.length}/{selected.exercises.length}</strong><p className="text-xs text-muted-foreground">Exercises</p></div>
            <div><strong>≈ {selected.calories} kcal</strong><p className="text-xs text-muted-foreground">Estimated burn</p></div>
          </div>
          <Button className="mt-6" onClick={() => setSelected(null)}>Back to workouts</Button>
        </div> : <>
          <img src={selected.image} alt={selected.name} className="max-h-44 w-full rounded-md object-cover" loading="lazy" width={1664} height={1008} onError={applyWorkoutImageFallback} />
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{selected.description}</p>
          <div className="exercise-meta flex-wrap">
            <span>{selected.difficulty}</span>
            <span>{selected.duration} min</span>
            <span>{selected.equipment}</span>
            <span>≈ {selected.calories} kcal</span>
          </div>

          {active && <div className="mb-4 flex items-center justify-between gap-3 rounded-md bg-secondary p-4">
            <div>
              <strong className="text-3xl" aria-label="Workout timer">{formatTime(seconds)}</strong>
              <p className="mt-1 text-xs text-muted-foreground">{paused ? 'Paused' : `Exercise ${currentExercise + 1} of ${selected.exercises.length}`}</p>
            </div>
            <Button variant="outline" onClick={() => setPaused(value => !value)}>{paused ? <Play /> : <Pause />}{paused ? 'Resume' : 'Pause'}</Button>
          </div>}

          {selected.exercises.map((exercise, index) => <div key={exercise.name} className="border-b py-3">
            <div className="flex items-center gap-3">
              {active && <input type="checkbox" aria-label={`Complete ${exercise.name}`} checked={done.includes(index)} onChange={() => toggleExercise(index)} className="size-4 accent-primary" />}
              <h3 className="text-sm font-semibold">{index + 1}. {exercise.name}</h3>
              {active && currentExercise === index && <span className="pill ml-auto">Current</span>}
            </div>
            <p className="mt-1 text-xs text-primary">{exercise.sets} {exercise.sets === 1 ? 'round' : 'sets'} · {formatDose(exercise.reps)}{exercise.rest > 0 ? ` · ${exercise.rest}s rest` : ''}</p>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">{exercise.instructions}</p>
          </div>)}

          <aside className="mt-4 rounded-md border border-warning/40 bg-warning-soft p-3 text-xs leading-5">
            <p className="font-semibold text-foreground">Safety and form</p>
            <p className="mt-1 text-muted-foreground">{selected.safetyTip}</p>
          </aside>

          {active ? <div className="mt-4">
            <Progress value={done.length} max={selected.exercises.length} />
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {currentExercise < selected.exercises.length - 1 ? <Button variant="outline" onClick={completeAndNext}><Check /> Complete & next exercise <ArrowRight /></Button> : <Button variant="outline" onClick={() => toggleExercise(currentExercise)} disabled={done.includes(currentExercise)}><Check /> Mark exercise completed</Button>}
              <Button onClick={finish} disabled={done.length !== selected.exercises.length} title={done.length !== selected.exercises.length ? `Tick all ${selected.exercises.length} steps to finish` : undefined}><CheckCircle2 /> Finish workout</Button>
            </div>
            <p className="mt-2 text-center text-[10px] text-muted-foreground">Complete each exercise to finish your session.</p>
          </div> : <Button className="w-full" onClick={() => setActive(true)}><Play /> Start workout</Button>}
        </>}
      </>}
    </Modal>

    <Modal open={confirmEnd} onClose={() => setConfirmEnd(false)} title="End this session?" description="This unfinished workout won’t be counted as completed.">
      <div className="form-actions">
        <Button variant="outline" onClick={() => setConfirmEnd(false)}>Keep going</Button>
        <Button variant="destructive" onClick={() => { setConfirmEnd(false); setSelected(null); setActive(false); }}>End session</Button>
      </div>
    </Modal>
  </>;
}
