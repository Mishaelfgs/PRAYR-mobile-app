import * as Notifications from 'expo-notifications';

import type { NotificationPreferences } from '@/types/database';
import { planNotifications } from '@/utils/reminder-plan';
import { HOUR, makeRequest, makeStreak } from './fixtures';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getLastNotificationResponse: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  AndroidImportance: { DEFAULT: 5 },
}));
const { replaceSchedule, getPermission, onNotificationOpened } =
  jest.requireActual<typeof import('@/lib/notifications')>('@/lib/notifications');

type Choices = Pick<NotificationPreferences, 'enabled' | 'reminder_times' | 'frequency' | 'streak_alerts' | 'prayer_request_reminders'>;
const prefs = (changes: Partial<Choices> = {}): Choices => ({
  enabled: true, reminder_times: ['07:00:00', '21:30:00'], frequency: 'daily', streak_alerts: true, prayer_request_reminders: false, ...changes,
});
const local = (day: number, hour: number, minute = 0) => new Date(2026, 2, day, hour, minute).getTime();
const iso = (at: number) => new Date(at).toISOString();
/** A streak last kept at this local time, read an hour later. */
const keptAt = (at: number, clockOffset = 0) =>
  makeStreak({
    current: 3, is_active: true, clockOffset,
    last_completed_at: iso(at + clockOffset), next_counts_at: iso(at + clockOffset + 12 * HOUR), expires_at: iso(at + clockOffset + 24 * HOUR),
  });

describe('planning', () => {
  it('plans nothing when reminders are off', () => {
    expect(planNotifications(prefs({ enabled: false }), keptAt(local(2, 18)), [makeRequest()], local(2, 19))).toEqual([]);
  });

  it('repeats daily with words that suit the hour', () => {
    expect(planNotifications(prefs(), makeStreak(), [], 0)).toEqual([
      { body: 'Good morning. Take a moment to pray today.', url: '/', trigger: { kind: 'daily', hour: 7, minute: 0 } },
      { body: 'Before the day ends, make time for prayer.', url: '/', trigger: { kind: 'daily', hour: 21, minute: 30 } },
    ]);
  });

  it('keeps to weekdays, and within what iOS allows', () => {
    const times = Array.from({ length: 20 }, (_, i) => `${String(i + 4).padStart(2, '0')}:00:00`);
    const plan = planNotifications(prefs({ frequency: 'weekdays', reminder_times: times }), keptAt(local(2, 18)), [], local(2, 19));
    const weekdays = plan.flatMap(({ trigger }) => (trigger.kind === 'weekly' ? [trigger.weekday] : []));
    expect([...new Set(weekdays)]).toEqual([2, 3, 4, 5, 6]);
    expect(plan.length).toBeLessThanOrEqual(64);
  });

  it('names a prayer only when asked, and only active ones', () => {
    const requests = [makeRequest({ id: 'a', title: 'Exams' }), makeRequest({ id: 'b', title: 'Old', status: 'answered' })];
    expect(JSON.stringify(planNotifications(prefs(), makeStreak(), requests, 0))).not.toContain('Exams');
    const plan = planNotifications(prefs({ prayer_request_reminders: true }), makeStreak(), requests, 0);
    expect(plan).toHaveLength(8);
    expect(plan[0]).toMatchObject({ body: 'Remember to pray about "Exams".', url: '/pray?requestId=a' });
    expect(JSON.stringify(plan)).not.toContain('Old');
  });

  const alertFor = (streak: ReturnType<typeof makeStreak>, now: number, changes = {}) =>
    planNotifications(prefs({ reminder_times: [], ...changes }), streak, [], now)[0];

  it('alerts two hours before the server says the streak ends', () => {
    expect(alertFor(keptAt(local(2, 18)), local(2, 19))).toMatchObject({
      body: 'Your prayer streak expires in 2 hours. Take a moment to pray.', trigger: { kind: 'date', at: local(3, 16) },
    });
  });

  it('corrects for a phone whose clock is wrong', () => {
    expect(alertFor(keptAt(local(2, 18), 3 * HOUR), local(2, 19)).trigger).toEqual({ kind: 'date', at: local(3, 16) });
  });

  it('moves a night-time alert to the evening before, once a prayer would count', () => {
    expect(alertFor(keptAt(local(2, 3)), local(2, 4)).trigger).toEqual({ kind: 'date', at: local(2, 21) }); // ends 3 am
    expect(alertFor(keptAt(local(2, 8, 30)), local(2, 9)).trigger).toEqual({ kind: 'date', at: local(2, 21) }); // ends 8:30 am
    expect(alertFor(keptAt(local(2, 0, 30)), local(2, 1)).body).toMatch(/^Your streak is waiting\. It expires at /);
  });

  it('sends no alert for an ended streak, a time already past, or when switched off', () => {
    expect(alertFor(makeStreak({ last_completed_at: iso(0) }), local(2, 19))).toBeUndefined();
    expect(alertFor(keptAt(local(2, 18)), local(3, 17))).toBeUndefined();
    expect(alertFor(keptAt(local(2, 18)), local(2, 19), { streak_alerts: false })).toBeUndefined();
  });
});

describe('scheduling on the phone', () => {
  const plan = [
    { body: 'a', url: '/', trigger: { kind: 'weekly', weekday: 2, hour: 7, minute: 0 } },
    { body: 'b', url: '/', trigger: { kind: 'date', at: 5 } },
  ] as const;
  const permission = (value: object) => jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(value as never);

  beforeEach(() => jest.clearAllMocks());

  it('replaces everything that was scheduled', async () => {
    permission({ granted: true });
    await replaceSchedule(plan);
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(jest.mocked(Notifications.scheduleNotificationAsync).mock.calls.map(([request]) => request)).toMatchObject([
      { content: { body: 'a', data: { url: '/' } }, trigger: { type: 'weekly', weekday: 2, hour: 7, minute: 0 } },
      { content: { body: 'b' }, trigger: { type: 'date', date: 5 } },
    ]);
  });

  it('clears, and schedules nothing, without permission', async () => {
    permission({ granted: false, canAskAgain: false });
    await replaceSchedule(plan);
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(await getPermission()).toBe('denied');
  });

  it('never mixes two plans, and recovers after a failure', async () => {
    permission({ granted: true });
    const log: string[] = [];
    jest.mocked(Notifications.cancelAllScheduledNotificationsAsync).mockImplementation(async () => void log.push('clear'));
    jest.mocked(Notifications.scheduleNotificationAsync).mockImplementation(async ({ content }) => {
      log.push(content.body!);
      return 'id';
    });
    jest.mocked(Notifications.cancelAllScheduledNotificationsAsync).mockRejectedValueOnce(new Error('busy'));
    const failed = replaceSchedule(plan);
    const first = replaceSchedule(plan);
    const second = replaceSchedule([plan[1]]);
    await expect(failed).rejects.toThrow('busy');
    await Promise.all([first, second]);
    expect(log).toEqual(['clear', 'a', 'b', 'clear', 'b']);
  });

  it('opens the link of a notification that launched the app, once', () => {
    jest.mocked(Notifications.getLastNotificationResponse).mockReturnValue({
      notification: { request: { content: { data: { url: '/pray?requestId=a' } } } },
    } as never);
    const open = jest.fn();
    onNotificationOpened(open);
    expect(open.mock.calls).toEqual([['/pray?requestId=a']]);
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  });
});
