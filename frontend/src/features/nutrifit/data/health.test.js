import { describe, it, expect } from 'vitest';
import { calculateBMI, nutritionTotals, sleepHours } from './health';
describe('Health demo rules', () => {
 it('calculates BMI using kilograms divided by meters squared', () => { expect(calculateBMI(72.5,175)).toEqual({value:23.7,category:'Healthy range'}); });
 it('rejects zero height instead of dividing by zero', () => { expect(calculateBMI(70,0)).toBeNull(); });
 it('sums nutrition after a meal is added', () => { expect(nutritionTotals([{calories:400,protein:20,carbs:45,fat:12},{calories:250,protein:10,carbs:30,fat:8}])).toEqual({calories:650,protein:30,carbs:75,fat:20}); });
 it('tracks overnight sleep across midnight', () => { expect(sleepHours('23:00','06:30')).toBe(7.5); });
});
