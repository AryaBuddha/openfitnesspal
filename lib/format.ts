/**
 * Date and number formatting helpers. Dates are handled as local-time
 * YYYY-MM-DD strings so a logged day never shifts across timezones.
 */

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/** Local-time YYYY-MM-DD for a Date. */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function diffDays(a: string, b: string): number {
  const ms = parseDateKey(a).getTime() - parseDateKey(b).getTime();
  return Math.round(ms / 86400000);
}

/** "Today", "Yesterday", "Tomorrow", or "Wednesday, Jul 26". */
export function humanDate(key: string): string {
  const today = todayKey();
  const delta = diffDays(key, today);
  if (delta === 0) return 'Today';
  if (delta === -1) return 'Yesterday';
  if (delta === 1) return 'Tomorrow';
  const d = parseDateKey(key);
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function shortDate(key: string): string {
  const d = parseDateKey(key);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function monthDayYear(key: string): string {
  const d = parseDateKey(key);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function weekdayShort(key: string): string {
  return WEEKDAYS[parseDateKey(key).getDay()].slice(0, 3);
}

/** Format a number without unnecessary decimals: 12.0 -> "12", 12.4 -> "12". */
export function fmtInt(n: number | undefined | null): string {
  if (n == null || Number.isNaN(n)) return '0';
  return Math.round(n).toLocaleString('en-US');
}

/** One decimal place, trailing zero trimmed: 12.0 -> "12", 12.34 -> "12.3". */
export function fmt1(n: number | undefined | null): string {
  if (n == null || Number.isNaN(n)) return '0';
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? `${r}` : `${r}`;
}

/** Format grams like "24g". */
export function grams(n: number | undefined | null): string {
  return `${fmt1(n ?? 0)}g`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function pct(part: number, whole: number): number {
  if (!whole) return 0;
  return clamp((part / whole) * 100, 0, 100);
}
