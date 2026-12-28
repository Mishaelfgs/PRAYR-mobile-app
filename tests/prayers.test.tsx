import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import * as prayerService from '@/services/prayer.service';
import { getStreak } from '@/services/session.service';
import { makeStreak } from './fixtures';
import * as profileService from '@/services/profile.service';
import type { AnsweredPrayer, PrayerRequest } from '@/types/database';
import { daysAgo, toDay } from '@/utils/dates';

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
jest.mock('@/services/session.service');

const service = jest.mocked(prayerService);
const offline = new TypeError('Network request failed');

const request = (changes: Partial<PrayerRequest>): PrayerRequest => ({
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

// A tiny stand-in for the server, so screens show what was really saved.
let saved: PrayerRequest[];
let testimony: AnsweredPrayer | null;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getStreak).mockResolvedValue(makeStreak());
  saved = [request({}), request({ id: 'job', title: 'New job', description: '', category: 'Career', status: 'archived' })];
  testimony = null;
  jest.mocked(profileService.getProfile).mockResolvedValue({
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
  });
  service.listPrayerRequests.mockImplementation(async () => [...saved]);
  service.getTestimony.mockImplementation(async () => testimony);
  service.createPrayerRequest.mockImplementation(async (next) => {
    saved = [request({ description: '', ...next }), ...saved];
  });
  service.updatePrayerRequest.mockImplementation(async (id, changes) => {
    saved = saved.map((item) => (item.id === id ? { ...item, ...changes } : item));
  });
  service.deletePrayerRequest.mockImplementation(async (id) => {
    saved = saved.filter((item) => item.id !== id);
  });
  service.markAnswered.mockImplementation(async (id, next) => {
    testimony = { id: 't1', user_id: 'user-1', prayer_request_id: id, created_at: next.answered_at, ...next };
    saved = saved.map((item) => (item.id === id ? { ...item, status: 'answered' } : item));
  });
});

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

it('adds a prayer with a new category, and shows it in the list', async () => {
  await open('/prayers');
  await press('Add a prayer');
  await press('Save prayer');
  expect(await screen.findByText('Give your prayer a short title.')).toBeTruthy();
  expect(service.createPrayerRequest).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText('Prayer'), ' My church ');
  await fireEvent.press(screen.getByText('+ New category'));
  await fireEvent.changeText(screen.getByLabelText('New category'), 'Community');
  await fireEvent.press(screen.getByText('High'));
  await fireEvent.changeText(screen.getByLabelText('Scripture reference (optional)'), 'Philippians 4:6');
  await press('Save prayer');

  expect(await screen.findByRole('button', { name: 'My church' })).toBeTruthy();
  expect(service.createPrayerRequest.mock.calls[0][0]).toMatchObject({
    title: 'My church', description: '', category: 'Community', priority: 'high', scripture_reference: 'Philippians 4:6',
  });
});

it('keeps what was typed when saving fails, and retries with the same id', async () => {
  service.createPrayerRequest.mockRejectedValueOnce(offline);
  await open('/prayers/new');
  await fireEvent.changeText(await screen.findByLabelText('Prayer'), 'Rest');
  await press('Save prayer');
  expect(await screen.findByText(/couldn't reach PRAYR/)).toBeTruthy();
  expect(screen.getByLabelText('Prayer').props.value).toBe('Rest');

  await press('Save prayer');
  await waitFor(() => expect(service.createPrayerRequest).toHaveBeenCalledTimes(2));
  const [first, second] = service.createPrayerRequest.mock.calls;
  expect(first[0].id).toMatch(/^[0-9a-f-]{36}$/);
  expect(second[0].id).toBe(first[0].id);
});

it('filters by status and searches', async () => {
  await open('/prayers');
  expect(await screen.findByRole('button', { name: 'My exams' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'New job' })).toBeNull();

  await fireEvent.changeText(screen.getByLabelText('Search'), 'zzz');
  expect(await screen.findByText('No matches here.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Search'), '');
  await fireEvent.press(screen.getByRole('radio', { name: 'Archived' }));
  expect(await screen.findByRole('button', { name: 'New job' })).toBeTruthy();
});

it('edits a prayer', async () => {
  await open('/prayers/exams');
  await press('Edit prayer');
  await fireEvent.changeText(await screen.findByLabelText('Prayer'), 'Final exams');
  await press('Save changes');
  await waitFor(() =>
    expect(service.updatePrayerRequest).toHaveBeenCalledWith('exams', {
      title: 'Final exams', description: 'Peace and focus', category: 'Education', priority: 'normal', scripture_reference: null,
    }),
  );
});

it('archives, then makes active again', async () => {
  await open('/prayers/exams');
  await press('Archive');
  await press('Make active again');
  expect(await screen.findByRole('button', { name: 'Mark as answered' })).toBeTruthy();
  expect(service.updatePrayerRequest.mock.calls).toEqual([
    ['exams', { status: 'archived' }],
    ['exams', { status: 'active' }],
  ]);
});

it('does not show a change that failed to save', async () => {
  service.updatePrayerRequest.mockRejectedValue(offline);
  await open('/prayers/exams');
  await press('Archive');
  expect(await screen.findByText(/couldn't reach PRAYR/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Mark as answered' })).toBeTruthy();
});

it('records how a prayer was answered', async () => {
  await open('/prayers/exams');
  await press('Mark as answered');
  await fireEvent.changeText(await screen.findByLabelText('What happened? (optional)'), 'I passed');
  await fireEvent.press(screen.getByText('Another day'));
  await fireEvent.changeText(screen.getByLabelText('Date (year-month-day)'), toDay(daysAgo(-1)));
  await press('Mark as answered');
  expect(await screen.findByText('Choose today or an earlier day.')).toBeTruthy();
  expect(service.markAnswered).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText('Yesterday'));
  await press('Mark as answered');
  await waitFor(() =>
    expect(service.markAnswered).toHaveBeenCalledWith('exams', {
      title: 'My exams', testimony: 'I passed', answered_at: daysAgo(1).toISOString(),
    }),
  );
});

it('shows a testimony on an answered prayer', async () => {
  await service.markAnswered('exams', { title: 'Passed!', testimony: 'All of them', answered_at: '2026-02-03T12:00:00Z' });
  await open('/prayers/exams');
  expect(await screen.findByText('Passed!')).toBeTruthy();
  expect(screen.getByText('All of them')).toBeTruthy();
  await press('Edit testimony');
  expect((await screen.findByLabelText('What happened? (optional)')).props.value).toBe('All of them');
});

it('deletes only after a second, explicit press', async () => {
  await open('/prayers/exams');
  await press('Delete');
  expect(service.deletePrayerRequest).not.toHaveBeenCalled();
  await press('Delete this prayer');
  await waitFor(() => expect(service.deletePrayerRequest).toHaveBeenCalledWith('exams'));
  expect(await screen.findByText('Nothing here yet.')).toBeTruthy();
});

it('explains a prayer that no longer exists', async () => {
  await open('/prayers/gone');
  expect(await screen.findByText("We couldn't find this prayer. It may have been deleted.")).toBeTruthy();
});
