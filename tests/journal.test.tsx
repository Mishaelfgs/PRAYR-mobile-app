import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { router } from 'expo-router';

import * as journalService from '@/services/journal.service';
import * as notificationService from '@/services/notification.service';
import * as prayerService from '@/services/prayer.service';
import * as profileService from '@/services/profile.service';
import * as sessionService from '@/services/session.service';
import type { AnsweredPrayer, JournalEntry } from '@/types/database';
import { activityWeeks, summarise } from '@/utils/activity';
import { monthEnd, monthStart, toDay } from '@/utils/dates';
import { answeredTimeline } from '@/utils/prayers';
import { activeStreak, makeRequest, onboardedProfile } from './fixtures';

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
jest.mock('@/services/journal.service');
jest.mock('@/services/notification.service');
jest.mock('@/services/prayer.service');
jest.mock('@/services/profile.service');
jest.mock('@/services/session.service');

const journal = jest.mocked(journalService);
const prayers = jest.mocked(prayerService);
const sessions = jest.mocked(sessionService);

const makeEntry = (changes: Partial<JournalEntry> = {}): JournalEntry => ({
  id: 'e1', user_id: 'user-1', title: 'A quiet morning', content: 'Thankful for rest.', mood: 'Grateful',
  prayer_request_id: null, entry_date: '2026-01-31', created_at: '2026-01-31T08:00:00Z', updated_at: '2026-01-31T08:00:00Z',
  ...changes,
});
const makeTestimony = (changes: Partial<AnsweredPrayer> = {}): AnsweredPrayer => ({
  id: 't1', user_id: 'user-1', prayer_request_id: 'exams', title: 'I passed', testimony: 'Calm all week.',
  answered_at: '2026-02-10T12:00:00Z', created_at: '2026-02-10T12:00:00Z', ...changes,
});

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(profileService.getProfile).mockResolvedValue(onboardedProfile);
  jest.mocked(notificationService.getNotificationPreferences).mockRejectedValue(new Error('not needed'));
  prayers.listPrayerRequests.mockResolvedValue([makeRequest()]);
  prayers.listTestimonies.mockResolvedValue([]);
  sessions.getStreak.mockResolvedValue(activeStreak(2, 1));
  sessions.countSessions.mockResolvedValue(3);
  sessions.getActivity.mockResolvedValue([]);
  journal.searchJournal.mockResolvedValue([makeEntry()]);
  journal.getJournalEntry.mockResolvedValue(makeEntry());
  journal.createJournalEntry.mockResolvedValue(undefined);
  journal.updateJournalEntry.mockResolvedValue(undefined);
  journal.deleteJournalEntry.mockResolvedValue(undefined);
});

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

describe('the journal', () => {
  it('writes an entry linked to a prayer, and goes back without asking', async () => {
    await open('/journal');
    await press('Write an entry');
    await fireEvent.changeText(await screen.findByLabelText('Title'), ' Peace ');
    await fireEvent.changeText(screen.getByLabelText('Your thoughts'), 'It is well.');
    await fireEvent.press(screen.getByText('Peaceful'));
    await fireEvent.press(await screen.findByText('My exams'));
    await press('Save entry');
    await waitFor(() => expect(screen).toHavePathname('/journal'));
    expect(journal.createJournalEntry.mock.calls[0][0]).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/), title: 'Peace', content: 'It is well.', mood: 'Peaceful',
      prayer_request_id: 'exams', entry_date: toDay(new Date()),
    });
  });

  it('keeps the words when saving fails, and retries with the same id', async () => {
    journal.createJournalEntry.mockRejectedValueOnce(new Error('offline'));
    await open('/journal/new');
    await fireEvent.changeText(await screen.findByLabelText('Title'), 'Peace');
    await press('Save entry');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save entry' })).toBeEnabled());
    expect(screen.getByLabelText('Title').props.value).toBe('Peace');
    await press('Save entry');
    await waitFor(() => expect(screen).toHavePathname('/journal'));
    const [first, second] = journal.createJournalEntry.mock.calls;
    expect(second[0].id).toBe(first[0].id);
  });

  it('asks before leaving unsaved words', async () => {
    await open('/journal');
    await press('Write an entry');
    await fireEvent.changeText(await screen.findByLabelText('Your thoughts'), 'Half a thought');
    await act(async () => router.back());
    expect(await screen.findByText('Leave without saving what you wrote?')).toBeTruthy();
    await press('Keep writing');
    expect(screen).toHavePathname('/journal/new');
    expect(screen.getByLabelText('Your thoughts').props.value).toBe('Half a thought');
    await act(async () => router.back());
    await press('Leave without saving');
    await waitFor(() => expect(screen).toHavePathname('/journal'));
    expect(journal.createJournalEntry).not.toHaveBeenCalled();
  });

  it('searches, and browses by month', async () => {
    await open('/journal');
    await screen.findByText('A quiet morning');
    journal.searchJournal.mockResolvedValue([]);
    await fireEvent.changeText(screen.getByLabelText('Search'), 'storm');
    expect(await screen.findByText('No entries here.')).toBeTruthy();
    expect(journal.searchJournal).toHaveBeenLastCalledWith({ search: 'storm', from: null, to: null }, 0);
    await fireEvent.press(screen.getByText('By month'));
    await press('Previous month');
    const last = monthStart(new Date(), -1);
    await waitFor(() =>
      expect(journal.searchJournal).toHaveBeenLastCalledWith({ search: 'storm', from: toDay(last), to: toDay(monthEnd(last)) }, 0),
    );
  });

  it('edits, and deletes only after a second press', async () => {
    await open('/journal/e1');
    await press('Edit entry');
    await fireEvent.changeText(await screen.findByLabelText('Title'), 'A calm morning');
    await press('Save entry');
    await waitFor(() => expect(screen).toHavePathname('/journal/e1'));
    expect(journal.updateJournalEntry.mock.calls[0][0]).toMatchObject({ id: 'e1', title: 'A calm morning', entry_date: '2026-01-31' });
    await press('Delete');
    expect(journal.deleteJournalEntry).not.toHaveBeenCalled();
    await press('Delete this entry');
    await waitFor(() => expect(journal.deleteJournalEntry.mock.calls[0][0]).toBe('e1'));
  });
});

describe('answered prayers', () => {
  it('leaves out prayers made active again, and keeps testimonies whose prayer was deleted', () => {
    const testimonies = [
      makeTestimony(),
      makeTestimony({ id: 't2', prayer_request_id: 'again' }),
      makeTestimony({ id: 't3', prayer_request_id: null }),
    ];
    const requests = [makeRequest({ status: 'answered' }), makeRequest({ id: 'again' })];
    expect(answeredTimeline(testimonies, requests).map(({ testimony }) => testimony.id)).toEqual(['t1', 't3']);
  });

  it('shows the story, grouped by month', async () => {
    prayers.listPrayerRequests.mockResolvedValue([makeRequest({ status: 'answered' })]);
    prayers.listTestimonies.mockResolvedValue([makeTestimony()]);
    await open('/answered-prayers');
    expect(await screen.findByText('Calm all week.')).toBeTruthy();
    expect(screen.getByText('February 2026')).toBeTruthy();
    await press('Open prayer');
    await waitFor(() => expect(screen).toHavePathname('/prayers/exams'));
  });
});

describe('activity', () => {
  const wednesday = new Date(2026, 11, 30, 9);
  const activity = [{ day: '2026-11-01', count: 5 }, { day: '2026-12-24', count: 1 }, { day: '2026-12-30', count: 2 }];

  it('lays out whole weeks ending with this one', () => {
    const weeks = activityWeeks(activity, 2, wednesday);
    expect(weeks.map((week) => [week[0].day, week[6].day])).toEqual([['2026-12-20', '2026-12-26'], ['2026-12-27', '2027-01-02']]);
    expect(weeks[1].map(({ count, isFuture }) => (isFuture ? 'later' : count))).toEqual([0, 0, 0, 2, 'later', 'later', 'later']);
  });

  it('totals the last days, today included', () => {
    expect(summarise(activity, 7, wednesday)).toEqual({ days: 2, prayers: 3 });
    expect(summarise(activity, 6, wednesday)).toEqual({ days: 1, prayers: 2 });
    expect(summarise(activity, null, wednesday)).toEqual({ days: 3, prayers: 8 });
  });

  it('shows real totals and reached milestones', async () => {
    sessions.getActivity.mockResolvedValue([{ day: toDay(new Date()), count: 2 }]);
    sessions.getStreak.mockResolvedValue(activeStreak(2, 1, { longest: 7 }));
    await open('/progress');
    expect(await screen.findByText('2 prayers on 1 day.')).toBeTruthy();
    expect(screen.getByLabelText('Streak of 7, reached')).toBeTruthy();
    expect(screen.getByLabelText('Streak of 14, not reached yet')).toBeTruthy();
  });
});
