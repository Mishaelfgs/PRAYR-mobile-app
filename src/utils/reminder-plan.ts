import { MAX_REMINDERS } from '@/constants/prayer-options';
import type { StreakReading } from '@/services/session.service';
import type { NotificationPreferences, PrayerRequest } from '@/types/database';

export type PlannedTrigger =
  | { kind: 'daily'; hour: number; minute: number }
  /** weekday runs from 1 (Sunday) to 7. */
  | { kind: 'weekly'; weekday: number; hour: number; minute: number }
  | { kind: 'date'; at: number };

export interface PlannedNotification {
  body: string;
  /** Where tapping it leads. */
  url: string;
  trigger: PlannedTrigger;
}

const HOUR = 3_600_000;
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const days = { daily: EVERY_DAY, weekdays: [2, 3, 4, 5, 6], weekends: [1, 7] };

function reminderText(hour: number): string {
  if (hour < 12) return 'Good morning. Take a moment to pray today.';
  if (hour < 17) return 'Pause for a moment and remember what matters.';
  return 'Before the day ends, make time for prayer.';
}

type Preferences = Pick<
  NotificationPreferences,
  'enabled' | 'reminder_times' | 'frequency' | 'streak_alerts' | 'prayer_request_reminders'
>;

/**
 * Everything the phone should have scheduled. Reminder times follow the phone's own clock,
 * like an alarm, so they stay right when someone travels.
 */
export function planNotifications(
  preferences: Preferences,
  streak: StreakReading,
  requests: readonly PrayerRequest[],
  now: number,
): PlannedNotification[] {
  if (!preferences.enabled) return [];
  const times = [...new Set(preferences.reminder_times.map((time) => time.slice(0, 5)))].sort().slice(0, MAX_REMINDERS);
  const active = preferences.prayer_request_reminders ? requests.filter(({ status }) => status === 'active') : [];
  const plan = times.flatMap((time, index): PlannedNotification[] => {
    const [hour, minute] = time.split(':').map(Number);
    const plain = { body: reminderText(hour), url: '/' };
    // The first reminder of the day names a prayer, a different one each weekday.
    const named = index === 0 && active.length > 0;
    if (!named && preferences.frequency === 'daily') return [{ ...plain, trigger: { kind: 'daily', hour, minute } }];
    return days[preferences.frequency].map((weekday) => {
      const request = active[weekday % active.length];
      return {
        ...(named ? { body: `Remember to pray about "${request.title}".`, url: `/pray?requestId=${request.id}` } : plain),
        trigger: { kind: 'weekly', weekday, hour, minute },
      };
    });
  });
  const alert = preferences.streak_alerts ? planStreakAlert(streak, now) : null;
  return alert ? [...plan, alert] : plan;
}

/** Two hours before the streak ends, or at 9 pm the evening before when that would be in the night. */
function planStreakAlert(streak: StreakReading, now: number): PlannedNotification | null {
  if (!streak.is_active || !streak.expires_at || !streak.next_counts_at) return null;
  // The phone schedules by its own clock, so server times are converted to it.
  const expires = Date.parse(streak.expires_at) - streak.clockOffset;
  const canGrow = Date.parse(streak.next_counts_at) - streak.clockOffset;
  let at = expires - 2 * HOUR;
  let body = 'Your prayer streak expires in 2 hours. Take a moment to pray.';
  const local = new Date(at);
  if (local.getHours() >= 22 || local.getHours() < 7) {
    if (local.getHours() < 7) local.setDate(local.getDate() - 1);
    // Never before a prayer could keep the streak going.
    at = Math.max(local.setHours(21, 0, 0, 0), canGrow);
    const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(expires));
    body = `Your streak is waiting. It expires at ${time}, so make some time for prayer.`;
  }
  return at > now ? { body, url: '/', trigger: { kind: 'date', at } } : null;
}
