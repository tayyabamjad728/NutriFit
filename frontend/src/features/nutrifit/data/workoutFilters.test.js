import { describe, expect, it } from 'vitest';
import { workoutCategories, workouts } from '@/data/workouts';
import { DEFAULT_WORKOUT_FILTERS, filterWorkouts } from './workoutFilters';

const filters = overrides => ({ ...DEFAULT_WORKOUT_FILTERS, ...overrides });

describe('Workout filters', () => {
  it.each(workoutCategories)('shows only the three workouts in %s', category => {
    const result = filterWorkouts(workouts, filters({ category }));
    expect(result).toHaveLength(3);
    expect(result.every(workout => workout.category === category)).toBe(true);
  });

  it('searches workout names without case sensitivity', () => {
    expect(filterWorkouts(workouts, filters({ query: '  PUSH-UP ' })).map(workout => workout.name)).toEqual([
      'Push-ups',
      'Modified Push-ups',
    ]);
  });

  it('filters by difficulty', () => {
    const result = filterWorkouts(workouts, filters({ difficulty: 'Advanced' }));
    expect(result).toHaveLength(3);
    expect(result.every(workout => workout.difficulty === 'Advanced')).toBe(true);
  });

  it('filters every duration range', () => {
    expect(filterWorkouts(workouts, filters({ duration: '10 minutes or less' })).every(workout => workout.duration <= 10)).toBe(true);
    expect(filterWorkouts(workouts, filters({ duration: '11–20 minutes' })).every(workout => workout.duration >= 11 && workout.duration <= 20)).toBe(true);
    expect(filterWorkouts(workouts, filters({ duration: '21–30 minutes' })).map(workout => workout.name)).toEqual(['Running']);
    expect(filterWorkouts(workouts, filters({ duration: 'Over 30 minutes' })).map(workout => workout.name)).toEqual(['Cycling']);
  });

  it('filters by required equipment', () => {
    const result = filterWorkouts(workouts, filters({ equipment: 'Dumbbells' }));
    expect(result).toHaveLength(4);
    expect(result.every(workout => workout.equipment === 'Dumbbells')).toBe(true);
  });

  it('combines category, search, difficulty, duration and equipment filters', () => {
    const result = filterWorkouts(workouts, filters({
      category: 'Strength Training',
      query: 'press',
      difficulty: 'Intermediate',
      duration: '11–20 minutes',
      equipment: 'Dumbbells and bench',
    }));
    expect(result.map(workout => workout.name)).toEqual(['Dumbbell Bench Press']);
  });
});
