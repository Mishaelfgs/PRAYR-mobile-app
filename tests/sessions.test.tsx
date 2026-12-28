import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { usePrayerTimer } from '@/hooks/use-prayer-timer';
import * as prayerService from '@/services/prayer.service';
import * as profileService from '@/services/profile.service';
import * as sessionService from '@/services/session.service';
import type { PrayerSession } from '@/types/database';
import { formatCountdown, formatTimer, streakAt } from '@/utils/streak';
import { renderHook } from '@testing-library/react-native';
import { activeStreak, HOUR, makeRequest, makeStreak, onboardedProfile } from './fixtures';

jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  isGoogleSignInEnabled: false,
  supabase: {
    auth: {
      onAuthStateChange: (listener: (event: string, session: unknown) => void) => {
        void Promise.resolve().then(() => listener('INITIAL_SESSION', { user: { id: 'user-1' } }));
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
    },
  },
}));
jest.mock('@/services/auth.service');
jest.mock('@/services/profile.service');
jest.mock('@/services/prayer.service');
jest.mock('@/services/session.service', () => ({
  ...jest.createMockFromModule<object>('@/services/session.service'),
  SESSIONS_PER_PAGE: 2,
}));

const sessions = jest.mocked(sessionService);
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(profileService.getProfile).mockResolvedValue(onboardedProfile);
  jest.mocked(prayerService.listPrayerRequests).mockResolvedValue([makeRequest()]);
  sessions.getStreak.mockResolvedValue(makeStreak());
  sessions.listSessions.mockResolvedValue([]);
});

describe('praying', () => {
  it('records only after the person confirms, then celebrates', async () => {
    sessions.recordPrayer.mockResolvedValue({ counted: true, streak: activeStreak(1, 0) });
    await renderRouter('./src/app');
    await press('Start Praying');
    await press("I'm finished");
    expect(await screen.findByText('Have you finished praying?')).toBeTruthy();
    expect(sessions.recordPrayer).not.toHaveBeenCalled();

    await press('Continue Praying');
    expect(screen.queryByText('Have you finished praying?')).toBeNull();
    await press("I'm finished");
    await press('Yes, I Have Prayed');

    expect(await screen.findByText('Your journey has begun.')).toBeTruthy();
    expect(sessions.recordPrayer.mock.calls[0][0]).toMatchObject({ requestId: 'exams', seconds: null });
    await press('Done');
    expect(await screen.findByText(/^27h 59m \d+s$/)).toBeTruthy();
  });

  it('never says a prayer was recorded when it was not, and retries as the same prayer', async () => {
    sessions.recordPrayer
      .mockRejectedValueOnce({ code: '57014', message: 'canceling statement due to statement timeout' })
      .mockResolvedValueOnce({ counted: true, streak: activeStreak(5, 0) });
    await renderRouter('./src/app', { initialUrl: '/pray?requestId=exams' });
    await press("I'm finished");
    await press('Yes, I Have Prayed');
    expect(await screen.findByText(/This prayer isn't recorded yet/)).toBeTruthy();
    expect(screen.queryByText('Your prayer is complete.')).toBeNull();

    await press('Yes, I Have Prayed');
    expect(await screen.findByText('Your prayer is complete.')).toBeTruthy();
    const [first, second] = sessions.recordPrayer.mock.calls;
    expect(first[0].eventId).toMatch(/^[0-9a-f-]{36}$/);
    expect(second[0].eventId).toBe(first[0].eventId);
  });

  it('explains an extra prayer that did not change the streak', async () => {
    sessions.recordPrayer.mockResolvedValue({ counted: false, streak: activeStreak(3, 2) });
    await renderRouter('./src/app', { initialUrl: '/pray' });
    expect(await screen.findByText('Be still, and pray.')).toBeTruthy();
    await press("I'm finished");
    await press('Yes, I Have Prayed');
    expect(await screen.findByText(/^It's saved in your history. To grow your streak, pray again between .+ and .+\.$/)).toBeTruthy();
    expect(sessions.recordPrayer.mock.calls[0][0].requestId).toBeNull();
  });
});

describe('the streak card', () => {
  it('speaks kindly when a streak has ended', async () => {
    sessions.getStreak.mockResolvedValue(activeStreak(4, 30, { current: 0, is_active: false }));
    await renderRouter('./src/app');
    expect(await screen.findByText("Your streak has ended, but your journey hasn't.")).toBeTruthy();
  });
});

it('shows history, loading earlier prayers on request', async () => {
  const make = (id: string, changes: Partial<PrayerSession> = {}): PrayerSession => ({
    id, user_id: 'user-1', prayer_request_id: 'exams', client_event_id: id, completed_at: '2026-01-02T12:00:00Z',
    duration_seconds: null, notes: null, streak_count: null, created_at: '2026-01-02T12:00:00Z', ...changes,
  });
  sessions.listSessions.mockImplementation(async (page) =>
    page === 0 ? [make('a', { duration_seconds: 95, streak_count: 2 }), make('b')] : [make('c', { prayer_request_id: null, streak_count: 1 })],
  );
  await renderRouter('./src/app', { initialUrl: '/history' });
  expect(await screen.findAllByText('My exams')).toHaveLength(2);
  expect(screen.getByText(/· 1:35$/)).toBeTruthy();
  expect(screen.getByText('Streak reached 2')).toBeTruthy();
  await press('Show earlier prayers');
  expect(await screen.findByText('Started a streak')).toBeTruthy();
  await waitFor(() => expect(screen.queryByText('Show earlier prayers')).toBeNull());
});

describe('streak maths on the device', () => {
  const now = Date.parse('2026-03-02T12:00:00Z');
  const streak = makeStreak({
    current: 3, is_active: true, last_completed_at: '2026-03-02T07:00:00Z',
    expires_at: '2026-03-03T07:00:00Z', next_counts_at: '2026-03-02T19:00:00Z',
  });

  it('counts down, and reads zero after expiry', () => {
    expect(streakAt(streak, now)).toMatchObject({ current: 3, remaining: 19 * HOUR, canGrow: false, hasEnded: false });
    expect(streakAt(streak, now + 7 * HOUR).canGrow).toBe(true);
    expect(streakAt(streak, now + 19 * HOUR)).toMatchObject({ current: 0, remaining: 0, isActive: false, hasEnded: true });
  });

  it('is not fooled by a wrong device clock', () => {
    const wrong = { ...streak, clockOffset: -5 * HOUR };
    expect(streakAt(wrong, now + 5 * HOUR).remaining).toBe(19 * HOUR);
  });

  it('formats times', () => {
    expect(formatCountdown(45_930_000)).toBe('12h 45m 30s');
    expect(formatCountdown(-5)).toBe('0h 0m 0s');
    expect([formatTimer(5), formatTimer(95), formatTimer(3725)]).toEqual(['0:05', '1:35', '1:02:05']);
  });
});

it('times prayer only when asked, leaving out pauses', async () => {
  jest.useFakeTimers({ now: 0 });
  try {
    const { result } = await renderHook(() => usePrayerTimer());
    await act(() => result.current.resume());
    expect(result.current.isRunning).toBe(false);
    await act(() => result.current.start());
    await act(() => jest.advanceTimersByTime(10_000));
    expect(result.current.seconds).toBe(10);
    await act(() => result.current.pause());
    await act(() => jest.advanceTimersByTime(60_000));
    await act(() => result.current.resume());
    await act(() => jest.advanceTimersByTime(5_000));
    expect(result.current.seconds).toBe(15);
  } finally {
    jest.useRealTimers();
  }
});
