// Real "today" helpers (always the user's own device date and timezone).
const pad = n => String(n).padStart(2, '0');

// 'YYYY-MM-DD' in the user's local timezone
export const todayISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// e.g. "Thursday, December 3, 2026"
export const formatLongDate = (d = new Date()) =>
  d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 12) return { text: 'Good morning', emoji: '☀️' };
  if (h < 18) return { text: 'Good afternoon', emoji: '🌤️' };
  return { text: 'Good evening', emoji: '🌙' };
}
