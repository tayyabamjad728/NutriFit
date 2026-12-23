export const DEFAULT_WORKOUT_FILTERS = {
  category: 'All workouts',
  query: '',
  difficulty: 'All difficulties',
  duration: 'All durations',
  equipment: 'All equipment',
};

export const durationOptions = [
  'All durations',
  '10 minutes or less',
  '11–20 minutes',
  '21–30 minutes',
  'Over 30 minutes',
];

function matchesDuration(workoutDuration, selectedDuration) {
  if (selectedDuration === '10 minutes or less') return workoutDuration <= 10;
  if (selectedDuration === '11–20 minutes') return workoutDuration >= 11 && workoutDuration <= 20;
  if (selectedDuration === '21–30 minutes') return workoutDuration >= 21 && workoutDuration <= 30;
  if (selectedDuration === 'Over 30 minutes') return workoutDuration > 30;
  return true;
}

export function filterWorkouts(items, filters = DEFAULT_WORKOUT_FILTERS) {
  const query = (filters.query || '').trim().toLowerCase();

  return items.filter(workout => {
    const matchesCategory = filters.category === 'All workouts' || workout.category === filters.category;
    const matchesSearch = workout.name.toLowerCase().includes(query);
    const matchesDifficulty = filters.difficulty === 'All difficulties' || workout.difficulty === filters.difficulty;
    const matchesEquipment = filters.equipment === 'All equipment' || workout.equipment === filters.equipment;

    return matchesCategory && matchesSearch && matchesDifficulty && matchesDuration(workout.duration, filters.duration) && matchesEquipment;
  });
}
