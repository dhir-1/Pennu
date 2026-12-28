import type { CalendarEvent, RepeatRule } from '../types/models';

const PAD = (n: number) => String(n).padStart(2, '0');

/** Local YYYY-MM-DD from a Date instance (no UTC drift!). */
export function toLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${PAD(date.getMonth() + 1)}-${PAD(date.getDate())}`;
}

/** Local YYYY-MM from a Date instance. */
export function toMonthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${PAD(date.getMonth() + 1)}`;
}

/** Parse YYYY-MM-DD into a local midnight Date safely. */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

/** Parse YYYY-MM into { year, month (1..12) }. */
export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const [y, m] = monthKey.split('-').map((n) => Number.parseInt(n, 10));
  return { year: y || new Date().getFullYear(), month: m || 1 };
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(year, month - 1 + delta, 1);
  return toMonthKey(d);
}

export function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getMonthBounds(monthKey: string): { start: string; end: string; daysCount: number } {
  const { year, month } = parseMonthKey(monthKey);
  const count = daysInMonth(year, month);
  return {
    start: `${year}-${PAD(month)}-01`,
    end: `${year}-${PAD(month)}-${PAD(count)}`,
    daysCount: count,
  };
}

/**
 * Returns local calendar week [start, end] (YYYY-MM-DD) containing `dateStr`,
 * honoring user's `firstDayOfWeek` (0=Sun, 1=Mon, ..., 6=Sat).
 */
export function getWeekBounds(dateStr: string, firstDayOfWeek = 1): { start: string; end: string } {
  const d = parseLocalDate(dateStr);
  const dow = d.getDay();
  const diff = (dow - firstDayOfWeek + 7) % 7;
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return { start: toLocalDateString(start), end: toLocalDateString(end) };
}

export function addDays(dateStr: string, delta: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + delta);
  return toLocalDateString(d);
}

export function daysBetween(fromStr: string, toStr: string): number {
  const a = parseLocalDate(fromStr);
  const b = parseLocalDate(toStr);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** Clamped month addition preserving anchor day where possible (e.g., Jan 31 + 1m -> Feb 28/29). */
export function addMonthsClamped(dateStr: string, months: number, anchorDay?: number): string {
  const d = parseLocalDate(dateStr);
  const targetDay = anchorDay ?? d.getDate();
  const totalMonths = d.getFullYear() * 12 + d.getMonth() + months;
  const newYear = Math.floor(totalMonths / 12);
  const newMonth1 = (totalMonths % 12) + 1;
  const clampedDay = Math.min(targetDay, daysInMonth(newYear, newMonth1));
  return `${newYear}-${PAD(newMonth1)}-${PAD(clampedDay)}`;
}

/**
 * Does a recurring event fall on `targetDate` (YYYY-MM-DD)?
 * Properly handles:
 * - none: exact match
 * - daily: any date >= event.date
 * - weekly: same weekday and >= event.date
 * - monthly: same day-of-month, clamped to month end (e.g. 31st hits Feb 28/29!)
 * - yearly: same month & day, with Feb 29 falling on Feb 28 in non-leap years
 */
export function eventOccursOnDate(event: Pick<CalendarEvent, 'date' | 'repeatRule'>, targetDate: string): boolean {
  if (targetDate < event.date) return false;
  if (event.repeatRule === 'none') return targetDate === event.date;

  const base = parseLocalDate(event.date);
  const target = parseLocalDate(targetDate);

  if (event.repeatRule === 'daily') return true;
  if (event.repeatRule === 'weekly') return base.getDay() === target.getDay();

  if (event.repeatRule === 'monthly') {
    const dim = daysInMonth(target.getFullYear(), target.getMonth() + 1);
    const expectedDay = Math.min(base.getDate(), dim);
    return target.getDate() === expectedDay;
  }

  if (event.repeatRule === 'yearly') {
    if (base.getMonth() !== target.getMonth()) return false;
    const dim = daysInMonth(target.getFullYear(), target.getMonth() + 1);
    const expectedDay = Math.min(base.getDate(), dim);
    return target.getDate() === expectedDay;
  }

  return false;
}

/** Compute next occurrence date >= fromDate (inclusive) for a recurring rule. */
export function getNextOccurrenceDate(
  baseDate: string,
  repeatRule: RepeatRule,
  fromDate: string = toLocalDateString()
): string | null {
  if (repeatRule === 'none') {
    return baseDate >= fromDate ? baseDate : null;
  }
  if (baseDate >= fromDate) return baseDate;

  const base = parseLocalDate(baseDate);
  const from = parseLocalDate(fromDate);

  if (repeatRule === 'daily') return fromDate;

  if (repeatRule === 'weekly') {
    const diff = (base.getDay() - from.getDay() + 7) % 7;
    return addDays(fromDate, diff);
  }

  if (repeatRule === 'monthly') {
    const dim = daysInMonth(from.getFullYear(), from.getMonth() + 1);
    const candidateDay = Math.min(base.getDate(), dim);
    const candidate = `${from.getFullYear()}-${PAD(from.getMonth() + 1)}-${PAD(candidateDay)}`;
    if (candidate >= fromDate) return candidate;
    return addMonthsClamped(candidate, 1, base.getDate());
  }

  if (repeatRule === 'yearly') {
    const y = from.getFullYear();
    const m = base.getMonth() + 1;
    const dim = daysInMonth(y, m);
    const d = Math.min(base.getDate(), dim);
    const candidate = `${y}-${PAD(m)}-${PAD(d)}`;
    if (candidate >= fromDate) return candidate;
    const ny = y + 1;
    const ndim = daysInMonth(ny, m);
    return `${ny}-${PAD(m)}-${PAD(Math.min(base.getDate(), ndim))}`;
  }

  return null;
}

/** Advance a recurring expense template date by one cycle. */
export function advanceRecurringDate(currentDate: string, frequency: Exclude<RepeatRule, 'none'>): string {
  if (frequency === 'daily') return addDays(currentDate, 1);
  if (frequency === 'weekly') return addDays(currentDate, 7);
  if (frequency === 'monthly') return addMonthsClamped(currentDate, 1);
  const d = parseLocalDate(currentDate);
  const ny = d.getFullYear() + 1;
  const m = d.getMonth() + 1;
  return `${ny}-${PAD(m)}-${PAD(Math.min(d.getDate(), daysInMonth(ny, m)))}`;
}

/** Combine local YYYY-MM-DD + HH:mm (or 09:00 default for all-day) minus leadMinutes. */
export function getReminderTriggerDate(event: Pick<CalendarEvent, 'date' | 'time' | 'allDay' | 'leadTimeMinutes'>, occurrenceDate: string): Date {
  const [y, m, d] = occurrenceDate.split('-').map((n) => Number.parseInt(n, 10));
  const [hh, mm] = !event.allDay && event.time
    ? event.time.split(':').map((n) => Number.parseInt(n, 10))
    : [9, 0];
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  dt.setMinutes(dt.getMinutes() - (event.leadTimeMinutes || 0));
  return dt;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatMonthLabel(monthKey: string, long = false): string {
  const { year, month } = parseMonthKey(monthKey);
  return `${(long ? MONTH_LONG : MONTH_SHORT)[month - 1]} ${year}`;
}

export function formatDateReadable(dateStr: string, todayStr: string = toLocalDateString()): string {
  if (dateStr === todayStr) return 'Today';
  if (dateStr === addDays(todayStr, -1)) return 'Yesterday';
  if (dateStr === addDays(todayStr, 1)) return 'Tomorrow';
  const d = parseLocalDate(dateStr);
  return `${DAY_SHORT[d.getDay()]}, ${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function formatTime12h(time24: string | null): string {
  if (!time24) return 'All day';
  const [hStr, mStr] = time24.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (!Number.isFinite(h)) return 'All day';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${PAD(m || 0)} ${ampm}`;
}

export function getWeekdayHeaders(firstDayOfWeek = 1): string[] {
  return Array.from({ length: 7 }, (_, i) => DAY_SHORT[(firstDayOfWeek + i) % 7]);
}

export function buildMonthCalendarCells(monthKey: string, firstDayOfWeek = 1): Array<{ date: string; inMonth: boolean }> {
  const { year, month } = parseMonthKey(monthKey);
  const first = new Date(year, month - 1, 1);
  const leading = (first.getDay() - firstDayOfWeek + 7) % 7;
  const total = daysInMonth(year, month);
  const cells: Array<{ date: string; inMonth: boolean }> = [];

  for (let i = leading - 1; i >= 0; i--) {
    cells.push({ date: toLocalDateString(new Date(year, month - 1, -i)), inMonth: false });
  }
  for (let day = 1; day <= total; day++) {
    cells.push({ date: `${year}-${PAD(month)}-${PAD(day)}`, inMonth: true });
  }
  const trailing = (7 - (cells.length % 7)) % 7;
  for (let i = 1; i <= trailing; i++) {
    cells.push({ date: toLocalDateString(new Date(year, month, i)), inMonth: false });
  }
  return cells;
}

export function getWeekRangeLabel(dateStr: string, firstDayOfWeek = 1): string {
  const { start, end } = getWeekBounds(dateStr, firstDayOfWeek);
  const s = parseLocalDate(start);
  const e = parseLocalDate(end);
  return `${DAY_SHORT[s.getDay()]}–${DAY_SHORT[e.getDay()]}`;
}
