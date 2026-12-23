import { describe, expect, it } from 'vitest';
import { validateFullName, validateFoodName, validatePassword, ageFromBirthDate } from './validators';
import { nutritionTotals } from './health';

describe('full name validation (BUG-004)', () => {
  it.each(['Ali Khan', "Mary-Jane O'Neil", 'Zoë Müller', 'علی خان'])('accepts %s', name => expect(validateFullName(name)).toBe(''));
  it.each(['Ali12', '12345', 'Ali@', 'A', '', '   '])('rejects %j', name => expect(validateFullName(name)).not.toBe(''));
});

describe('food name validation (BUG-010)', () => {
  it.each(['Apple', 'Rice', 'Chicken Breast', 'Banana', 'Mutton qeema', 'Chicken (boiled)', 'Vitamin B12'])('accepts %s', name => expect(validateFoodName(name)).toBe(''));
  it.each(['12', '12345', '999', '', ' ', '-', 'mutton@@@', 'chicken#rice', 'rice$$', 'food<script>', 'a'.repeat(101)])('rejects %j', name => expect(validateFoodName(name)).not.toBe(''));
});

describe('password validation', () => {
  it('needs 8 characters', () => { expect(validatePassword('short')).not.toBe(''); expect(validatePassword('longenough1')).toBe(''); });
});

describe('age calculation', () => {
  it('counts whole years', () => {
    expect(ageFromBirthDate('2010-06-15', new Date('2026-06-14'))).toBe(15);
    expect(ageFromBirthDate('2010-06-15', new Date('2026-06-15'))).toBe(16);
  });
});

describe('nutrition totals (BUG-009)', () => {
  it('sums meals and never counts the same meal twice', () => {
    const meal = { id: 'a', calories: 100, protein: 5, carbs: 10, fat: 2 };
    expect(nutritionTotals([meal, meal, { id: 'b', calories: 50, protein: 1, carbs: 5, fat: 1 }])).toEqual({ calories: 150, protein: 6, carbs: 15, fat: 3 });
  });
  it('ignores missing or invalid numbers instead of producing NaN', () => {
    expect(nutritionTotals([{ id: 'a', calories: 'x', protein: undefined, carbs: 4, fat: null }])).toEqual({ calories: 0, protein: 0, carbs: 4, fat: 0 });
  });
  it('is empty-safe', () => expect(nutritionTotals([])).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 }));
});
