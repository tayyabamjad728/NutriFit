import { z } from 'zod';

// Letters from any language (with combining marks), separated by single spaces, hyphens or apostrophes.
// Accepts "Ali Khan", "Mary-Jane O'Neil", "Zoë", "علی خان". Rejects "Ali12", "12345", "Ali@".
const NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;

export const fullName = z.string().trim()
  .min(2, 'Enter your full name (at least 2 letters).')
  .max(100, 'Name is too long.')
  .refine(v => NAME_PATTERN.test(v), 'Name can only contain letters, spaces, hyphens and apostrophes. Numbers and symbols are not allowed.');

export const emailField = z.string().trim().toLowerCase().email('Enter a valid email address.').max(254);

export const passwordField = z.string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password is too long.');

// Food-name rules are mirrored in the frontend. Common punctuation is deliberately
// restricted so symbols such as @, #, $, %, ! and * cannot be submitted.
const FOOD_PATTERN = /^[\p{L}\p{M}0-9]+(?:[ '\u2019-][\p{L}\p{M}0-9]+)*(?: \([\p{L}\p{M}0-9]+(?:[ '\u2019-][\p{L}\p{M}0-9]+)*\))?$/u;
export function validateFoodName(value) {
  const name = String(value || '').trim().replace(/\s+/g, ' ');
  if (!name) return { ok: false, error: 'Enter a food name.' };
  if (name.length > 100) return { ok: false, error: 'Food name is too long (maximum 100 characters).' };
  if (/^[\d\s]+$/.test(name)) return { ok: false, error: 'A food name cannot be only numbers. Enter a food such as “Apple” or “Chicken breast”.' };
  const letters = (name.match(/\p{L}/gu) || []).length;
  if (letters < 2) return { ok: false, error: 'Enter a real food name (at least 2 letters).' };
  if (!FOOD_PATTERN.test(name)) return { ok: false, error: 'Food name can use letters, numbers, spaces, hyphens and apostrophes only. Special characters are not allowed.' };
  return { ok: true, name };
}
export { NAME_PATTERN };
