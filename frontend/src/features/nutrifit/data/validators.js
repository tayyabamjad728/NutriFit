// Client-side checks that mirror the server rules (the server always validates again).
// Letters from any language, separated by single spaces, hyphens or apostrophes.
const NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;

export function validateFullName(value) {
  const name = String(value || '').trim();
  if (!name) return 'Enter your full name.';
  if (name.length < 2) return 'Enter your full name (at least 2 letters).';
  if (name.length > 100) return 'Name is too long.';
  if (!NAME_PATTERN.test(name)) return 'Name can only contain letters, spaces, hyphens and apostrophes. Numbers and symbols are not allowed.';
  return '';
}

export function validateFoodName(value) {
  const name = String(value || '').trim().replace(/\s+/g, ' ');
  if (!name) return 'Enter a food name.';
  if (name.length > 100) return 'Food name is too long (maximum 100 characters).';
  if (/^[\d\s]+$/.test(name)) return 'A food name cannot be only numbers. Try “Apple” or “Chicken breast”.';
  if ((name.match(/\p{L}/gu) || []).length < 2) return 'Enter a real food name (at least 2 letters).';
  // Allow food-name characters only: letters, digits, spaces, hyphens, apostrophes,
  // and one optional parenthetical description (e.g. Chicken (boiled)).
  const foodNamePattern = /^[\p{L}\p{M}0-9]+(?:[ '\u2019-][\p{L}\p{M}0-9]+)*(?: \([\p{L}\p{M}0-9]+(?:[ '\u2019-][\p{L}\p{M}0-9]+)*\))?$/u;
  if (!foodNamePattern.test(name)) return 'Food name can use letters, numbers, spaces, hyphens and apostrophes only. Special characters are not allowed.';
  return '';
}

export function validatePassword(value) {
  if (!value) return 'Enter a password.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  return '';
}

export const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

// whole years between a birth date and today (kept for forms that ask for a date of birth)
export function ageFromBirthDate(birth, today = new Date()) {
  const b = new Date(birth);
  if (Number.isNaN(b.getTime())) return null;
  let age = today.getFullYear() - b.getFullYear();
  const beforeBirthday = today.getMonth() < b.getMonth() || (today.getMonth() === b.getMonth() && today.getDate() < b.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}
