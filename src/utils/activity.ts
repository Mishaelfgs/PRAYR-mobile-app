import type { ActivityDay } from '@/types/database';
import { daysAgo, toDay } from '@/utils/dates';

export interface CalendarCell {
  day: string;
  count: number;
  /** Later than today, so there is nothing to show yet. */
  isFuture: boolean;
}

/** Whole weeks ending with the current one, each from Sunday to Saturday. */
export function activityWeeks(activity: readonly ActivityDay[], weeks: number, today = new Date()): CalendarCell[][] {
  const counts = new Map(activity.map(({ day, count }) => [day, count]));
  const daysToSaturday = 6 - today.getDay();
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const ago = (weeks - 1 - week) * 7 + (6 - weekday) - daysToSaturday;
      const day = toDay(daysAgo(ago, today));
      return { day, count: counts.get(day) ?? 0, isFuture: ago < 0 };
    }),
  );
}

/** Totals for the last so many days including today, or for all time. */
export function summarise(activity: readonly ActivityDay[], days: number | null, today = new Date()) {
  const from = days === null ? '' : toDay(daysAgo(days - 1, today));
  const included = activity.filter(({ day }) => day >= from);
  return { days: included.length, prayers: included.reduce((sum, { count }) => sum + count, 0) };
}
