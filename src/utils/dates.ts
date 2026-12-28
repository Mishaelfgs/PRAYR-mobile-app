const pad = (value: number) => String(value).padStart(2, '0');

/** A local calendar day as "YYYY-MM-DD". */
export function toDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local noon on a "YYYY-MM-DD" day, or null when there is no such day. */
export function fromDay(day: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return toDay(date) === day ? date : null;
}

export function daysAgo(days: number, from = new Date()): Date {
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() - days, 12);
}

/** An ISO timestamp as a local time, such as "7:00 PM". */
export function formatTimeOfDay(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

/** An ISO timestamp as a short local date, such as "28 Dec 2026". */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}

/** A "YYYY-MM-DD" day as a short date, such as "28 Dec 2026". */
export function formatDay(day: string): string {
  const date = fromDay(day);
  return date ? formatDate(date.toISOString()) : day;
}

/** Such as "December 2026". */
export function formatMonth(date: Date): string {
  return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(date);
}

/** Local noon on the first day of the month, moved by a number of months. */
export function monthStart(date: Date, move = 0): Date {
  return new Date(date.getFullYear(), date.getMonth() + move, 1, 12);
}

export function monthEnd(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 12);
}
