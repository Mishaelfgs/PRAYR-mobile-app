import AsyncStorage from '@react-native-async-storage/async-storage';
import { onlineManager, QueryClient } from '@tanstack/react-query';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { deleteCache, keepCacheSaved, restoreCache } from '@/lib/offline-cache';
import { addPendingPrayer, listPendingPrayers, removePendingPrayer } from '@/lib/pending-prayers';
import { sessionKey } from '@/lib/saved-session';
import * as notificationService from '@/services/notification.service';
import * as prayerService from '@/services/prayer.service';
import * as profileService from '@/services/profile.service';
import * as sessionService from '@/services/session.service';
import { friendlyError, isConnectionError } from '@/utils/friendly-error';
import { activeStreak, makeRequest, onboardedProfile } from './fixtures';

let mockEmit: (event: string, session: unknown) => void;
jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  isGoogleSignInEnabled: false,
  supabase: {
    auth: {
      onAuthStateChange: (listener: typeof mockEmit) => {
        mockEmit = listener;
        // What Supabase reports for an old session while there is no connection.
        void Promise.resolve().then(() => listener('INITIAL_SESSION', null));
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
    },
  },
}));
jest.mock('@/services/notification.service');
jest.mock('@/services/prayer.service');
jest.mock('@/services/profile.service');
jest.mock('@/services/session.service');

const sessions = jest.mocked(sessionService);
const offline = new Error('fetch failed: Unable to resolve host');
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const cacheKey = 'prayr.cache.v1.user-1';

function answer(online: boolean) {
  const reply = <T,>(value: T) => async (): Promise<T> => {
    if (!online) throw offline;
    return value;
  };
  jest.mocked(profileService.getProfile).mockImplementation(reply(onboardedProfile));
  jest.mocked(prayerService.listPrayerRequests).mockImplementation(reply([makeRequest()]));
  jest.mocked(notificationService.getNotificationPreferences).mockImplementation(reply(null as never));
  sessions.getStreak.mockImplementation(reply(activeStreak(4, 13)));
  sessions.recordPrayer.mockImplementation(reply({ counted: true, streak: activeStreak(5, 0) }));
}

beforeEach(async () => {
  jest.resetAllMocks();
  await AsyncStorage.clear();
  await AsyncStorage.setItem(sessionKey, JSON.stringify({ refresh_token: 'r', user: { id: 'user-1' } }));
  onlineManager.setOnline(true);
});

/** Leaves behind what a previous visit would have saved. */
async function saveCopy() {
  const client = new QueryClient();
  const stop = keepCacheSaved(client, 'user-1');
  client.setQueryData(['profile', 'user-1'], onboardedProfile);
  client.setQueryData(['prayer-requests'], [makeRequest()]);
  client.setQueryData(['streak'], activeStreak(4, 13));
  client.setQueryData(['journal', 'list'], ['my secret page']);
  await waitFor(async () => expect(await AsyncStorage.getItem(cacheKey)).toContain('My exams'), { timeout: 5000 });
  stop();
  client.clear();
}

it('recognises a lost connection on every platform', () => {
  for (const message of ['fetch failed: timeout', 'TypeError: Failed to fetch', 'Network request failed', 'Load failed']) {
    expect(isConnectionError({ message })).toBe(true);
  }
  expect(isConnectionError({ code: '42501', message: 'permission denied' })).toBe(false);
  expect(friendlyError(offline)).toMatch(/Check your connection/);
});

it('opens with saved prayers when there is no connection, and never saves the journal', async () => {
  await saveCopy();
  expect(await AsyncStorage.getItem(cacheKey)).not.toContain('secret');
  answer(false);
  await renderRouter('./src/app');
  await act(async () => onlineManager.setOnline(false));
  expect(await screen.findByText('My exams')).toBeTruthy();
  expect(screen.getAllByText('4')).toHaveLength(3); // current, longest and total
  expect(await screen.findByText("You're offline. This is what was last saved on this phone.")).toBeTruthy();
});

it('keeps a prayer made offline, never calls it recorded, and sends it once connected', async () => {
  await saveCopy();
  answer(false);
  await renderRouter('./src/app', { initialUrl: '/pray?requestId=exams' });
  await act(async () => onlineManager.setOnline(false));
  await press("I'm finished");
  await press('Yes, I Have Prayed');
  expect(await screen.findByText('Kept on this phone for now.')).toBeTruthy();
  expect(screen.queryByText('Your prayer is complete.')).toBeNull();
  const [kept] = await listPendingPrayers('user-1');
  expect(Object.keys(kept).sort()).toEqual(['eventId', 'requestId', 'seconds']); // no time to manipulate
  await press('Done');
  expect(await screen.findByText(/^1 prayer is waiting to be sent/)).toBeTruthy();
  expect(screen.getAllByText('4')).toHaveLength(3); // current, longest and total

  answer(true);
  sessions.getStreak.mockResolvedValue(activeStreak(5, 0));
  sessions.recordPrayer.mockClear();
  await act(async () => onlineManager.setOnline(true));
  await waitFor(() => expect(screen.queryByText(/waiting to be sent/)).toBeNull());
  expect(sessions.recordPrayer.mock.calls).toEqual([[kept]]);
  expect(await listPendingPrayers('user-1')).toEqual([]);
  expect(await screen.findAllByText('5')).toHaveLength(3);
});

it('logs out when the server ends the session, deleting the saved copy', async () => {
  await saveCopy();
  answer(true);
  await renderRouter('./src/app');
  expect(await screen.findByText('My exams')).toBeTruthy();
  await AsyncStorage.removeItem(sessionKey);
  await act(async () => mockEmit('SIGNED_OUT', null));
  await waitFor(() => expect(screen).toHavePathname('/login'));
  expect(await AsyncStorage.getItem(cacheKey)).toBeNull();
});

it('keeps one copy per prayer, and does not lose any when they change together', async () => {
  const prayer = (eventId: string) => ({ eventId, requestId: null, seconds: null });
  await Promise.all(['a', 'b', 'a', 'c'].map((id) => addPendingPrayer('user-1', prayer(id))));
  await Promise.all([removePendingPrayer('user-1', 'b'), addPendingPrayer('user-1', prayer('d'))]);
  expect((await listPendingPrayers('user-1')).map(({ eventId }) => eventId)).toEqual(['a', 'c', 'd']);
  expect(await listPendingPrayers('user-2')).toEqual([]);
});

it('restores a copy whose last refresh failed as loaded but out of date', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const stop = keepCacheSaved(client, 'user-1');
  client.setQueryData(['streak'], activeStreak(4, 13));
  await client.fetchQuery({ queryKey: ['streak'], queryFn: () => Promise.reject(offline), staleTime: 0 }).catch(() => undefined);
  await waitFor(async () => expect(await AsyncStorage.getItem(cacheKey)).toContain('streak'), { timeout: 5000 });
  stop();
  const next = new QueryClient();
  await restoreCache(next, 'user-1');
  expect(next.getQueryState(['streak'])).toMatchObject({ status: 'success', error: null, isInvalidated: true, data: { current: 4 } });
  await deleteCache('user-1');
  expect(await AsyncStorage.getItem(cacheKey)).toBeNull();
  client.clear();
  next.clear();
});
