import type { StreakReading } from '@/services/session.service';
import type { PrayerRequest, Profile } from '@/types/database';

export const HOUR = 3_600_000;
export const inHours = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();

export const makeStreak = (changes: Partial<StreakReading> = {}): StreakReading => ({
  current: 0,
  longest: 0,
  total_periods: 0,
  last_completed_at: null,
  expires_at: null,
  next_counts_at: null,
  is_active: false,
  server_now: new Date().toISOString(),
  clockOffset: 0,
  ...changes,
});

/** A streak whose last counted prayer was this many hours ago. */
export const activeStreak = (current: number, hoursAgo: number, changes: Partial<StreakReading> = {}) =>
  makeStreak({
    current,
    longest: current,
    total_periods: current,
    last_completed_at: inHours(-hoursAgo),
    expires_at: inHours(28 - hoursAgo),
    next_counts_at: inHours(18 - hoursAgo),
    is_active: true,
    ...changes,
  });

export const makeRequest = (changes: Partial<PrayerRequest> = {}): PrayerRequest => ({
  id: 'exams',
  user_id: 'user-1',
  title: 'My exams',
  description: 'Peace and focus',
  category: 'Education',
  priority: 'normal',
  status: 'active',
  scripture_reference: null,
  last_prayed_at: null,
  created_at: '2026-01-01T12:00:00Z',
  updated_at: '2026-01-01T12:00:00Z',
  ...changes,
});

export const onboardedProfile: Profile = {
  id: 'user-1',
  full_name: 'Ana Silva',
  email: 'ana@example.com',
  avatar_url: null,
  timezone: 'UTC',
  prayer_times: [],
  onboarding_step: 4,
  onboarding_completed: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};
