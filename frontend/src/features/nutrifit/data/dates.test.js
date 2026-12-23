import { describe, it, expect } from 'vitest';
import { todayISO, formatLongDate, greeting } from './dates';
describe('Date helpers', () => {
 it('formats the local date as YYYY-MM-DD', () => { expect(todayISO(new Date(2026, 11, 3))).toBe('2026-12-03'); });
 it('writes a long English date', () => { expect(formatLongDate(new Date(2026, 11, 3))).toBe('Thursday, December 3, 2026'); });
 it('greets by time of day', () => {
  expect(greeting(new Date(2026, 11, 3, 8)).text).toBe('Good morning');
  expect(greeting(new Date(2026, 11, 3, 14)).text).toBe('Good afternoon');
  expect(greeting(new Date(2026, 11, 3, 20)).text).toBe('Good evening');
 });
});
