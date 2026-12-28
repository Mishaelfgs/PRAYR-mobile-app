import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { choosePhoto } from '@/lib/photo';
import { deleteAccount } from '@/services/auth.service';
import * as notificationService from '@/services/notification.service';
import * as prayerService from '@/services/prayer.service';
import * as sessionService from '@/services/session.service';
import type { Profile } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';
import { initials } from '@/utils/initials';
import { makeStreak, onboardedProfile } from './fixtures';

const PATH = 'user-1/avatar.jpg';
let mockProfile: Profile;
const mockStore = { upload: jest.fn(), remove: jest.fn(), download: jest.fn() };
const mockRpc = jest.fn();

jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  isGoogleSignInEnabled: false,
  supabase: {
    auth: {
      onAuthStateChange: (listener: (event: string, session: unknown) => void) => {
        void Promise.resolve().then(() => listener('INITIAL_SESSION', { user: { id: 'user-1' } }));
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
      signOut: async () => ({ error: null }),
    },
    rpc: (...args: unknown[]) => mockRpc(...args),
    storage: { from: () => mockStore },
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        update: (change: Partial<Profile>) => {
          mockProfile = { ...mockProfile, ...change, updated_at: `${mockProfile.updated_at}+` };
          return query;
        },
        single: async () => ({ data: mockProfile, error: null }),
      };
      return query;
    },
  },
}));
jest.mock('@/lib/photo', () => ({ choosePhoto: jest.fn() }));
jest.mock('@/services/prayer.service');
jest.mock('@/services/session.service');
jest.mock('@/services/notification.service');

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const open = () => renderRouter('./src/app', { initialUrl: '/settings/profile' });

beforeEach(() => {
  jest.clearAllMocks();
  mockProfile = onboardedProfile;
  mockStore.upload.mockResolvedValue({ error: null });
  mockStore.remove.mockResolvedValue({ error: null });
  mockStore.download.mockResolvedValue({ data: new Blob(['photo']), error: null });
  mockRpc.mockResolvedValue({ error: null });
  jest.mocked(prayerService.listPrayerRequests).mockResolvedValue([]);
  jest.mocked(notificationService.getNotificationPreferences).mockRejectedValue(new Error('not needed'));
  jest.mocked(sessionService.getStreak).mockResolvedValue(makeStreak());
});

it('saves a chosen photo, then offers to change or remove it', async () => {
  jest.mocked(choosePhoto).mockResolvedValue(btoa('\xff\xd8photo'));
  await open();
  expect(await screen.findByText('AS')).toBeTruthy();
  await press('Add a photo');
  expect(await screen.findByRole('button', { name: 'Change photo' })).toBeTruthy();
  const [path, bytes, options] = mockStore.upload.mock.calls[0];
  expect([path, options]).toEqual([PATH, { contentType: 'image/jpeg', upsert: true }]);
  expect(Array.from(new Uint8Array(bytes)).slice(0, 3)).toEqual([0xff, 0xd8, 'p'.charCodeAt(0)]);
  await waitFor(() => expect(mockStore.download).toHaveBeenCalledWith(PATH));

  await press('Remove photo');
  expect(await screen.findByRole('button', { name: 'Add a photo' })).toBeTruthy();
  expect(mockStore.remove).toHaveBeenCalledWith([PATH]);
  expect(mockProfile.avatar_url).toBeNull();
  expect(screen.getByText('AS')).toBeTruthy();
});

it('changes nothing when no photo is chosen', async () => {
  jest.mocked(choosePhoto).mockResolvedValue(null);
  await open();
  await press('Add a photo');
  await waitFor(() => expect(choosePhoto).toHaveBeenCalled());
  expect(await screen.findByRole('button', { name: 'Add a photo' })).toBeEnabled();
  expect(mockStore.upload).not.toHaveBeenCalled();
});

it('says so when a photo could not be saved, and does not pretend otherwise', async () => {
  jest.mocked(choosePhoto).mockResolvedValue(btoa('photo'));
  mockStore.upload.mockResolvedValue({ error: new TypeError('Network request failed') });
  await open();
  await press('Add a photo');
  expect(await screen.findByText(/We couldn't reach PRAYR/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Add a photo' })).toBeTruthy();
  expect(mockProfile.avatar_url).toBeNull();
});

it('deletes the photo before the account, and keeps the account if that fails', async () => {
  mockStore.remove.mockResolvedValueOnce({ error: new Error('no') });
  await expect(deleteAccount('user-1')).rejects.toThrow('no');
  expect(mockRpc).not.toHaveBeenCalled();
  await deleteAccount('user-1');
  expect(mockStore.remove).toHaveBeenLastCalledWith([PATH]);
  expect(mockRpc).toHaveBeenCalledWith('delete_account');
});

it('words photo problems kindly, and finds initials', () => {
  expect(friendlyError({ code: 'photo_unreadable' })).toMatch(/try another one/);
  expect(friendlyError({ message: 'Bucket not found' })).toMatch(/latest update/);
  expect(['Ana Silva', ' ana  maria de lima ', 'Ana', 'élodie', ''].map(initials)).toEqual(['AS', 'AL', 'A', 'É', '']);
});
