import * as WebBrowser from 'expo-web-browser';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { policyUrl, policyVersion } from '@/constants/policy';
import * as authService from '@/services/auth.service';
import * as notificationService from '@/services/notification.service';
import * as prayerService from '@/services/prayer.service';
import * as profileService from '@/services/profile.service';
import { getStreak } from '@/services/session.service';
import { makeStreak, onboardedProfile } from './fixtures';

let mockSession: { user: { id: string } } | null;
jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  isGoogleSignInEnabled: false,
  supabase: {
    auth: {
      onAuthStateChange: (listener: (event: string, session: unknown) => void) => {
        void Promise.resolve().then(() => listener('INITIAL_SESSION', mockSession));
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
    },
  },
}));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({ type: 'opened' })) }));
jest.mock('@/services/auth.service');
jest.mock('@/services/notification.service');
jest.mock('@/services/prayer.service');
jest.mock('@/services/profile.service');
jest.mock('@/services/session.service');

const press = async (role: 'button' | 'checkbox', name: string | RegExp) =>
  fireEvent.press(await screen.findByRole(role, { name }));
const notAgreed = { ...onboardedProfile, policy_accepted_at: null, policy_version: null };

beforeEach(() => {
  jest.clearAllMocks();
  mockSession = { user: { id: 'user-1' } };
  jest.mocked(getStreak).mockResolvedValue(makeStreak());
  jest.mocked(prayerService.listPrayerRequests).mockResolvedValue([]);
  jest.mocked(notificationService.getNotificationPreferences).mockRejectedValue(new Error('not needed'));
});

it('creates an account only once both boxes are ticked', async () => {
  mockSession = null;
  jest.mocked(authService.signUp).mockResolvedValue(true);
  await renderRouter('./src/app', { initialUrl: '/signup' });
  await fireEvent.changeText(await screen.findByLabelText('Name'), 'Ana');
  await fireEvent.changeText(screen.getByLabelText('Email'), 'ana@example.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'long-enough');
  await press('button', 'Create account');
  expect(await screen.findByText(/people aged 18 and over/)).toBeTruthy();
  await press('checkbox', "I'm 18 or over.");
  expect(await screen.findByText(/needs your agreement/)).toBeTruthy();
  expect(authService.signUp).not.toHaveBeenCalled();

  await press('button', 'Read the privacy policy');
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(policyUrl);
  await press('checkbox', /^I agree that PRAYR can store/);
  await press('button', 'Create account');
  await waitFor(() => expect(authService.signUp).toHaveBeenCalledWith('Ana', 'ana@example.com', 'long-enough'));
});

it('asks an existing account once, before showing anything else', async () => {
  jest.mocked(profileService.getProfile).mockResolvedValue(notAgreed);
  jest.mocked(profileService.acceptPolicy).mockResolvedValue({ ...notAgreed, policy_accepted_at: '2026-12-28T10:00:00Z' });
  await renderRouter('./src/app', { initialUrl: '/journal' });
  expect(await screen.findByText('Before you continue')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Log out' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Delete account' })).toBeTruthy();
  await press('button', 'Continue');
  expect(await screen.findByText(/people aged 18 and over/)).toBeTruthy();
  expect(profileService.acceptPolicy).not.toHaveBeenCalled();

  await press('checkbox', "I'm 18 or over.");
  await press('checkbox', /^I agree that PRAYR can store/);
  await press('button', 'Continue');
  await waitFor(() => expect(screen.queryByText('Before you continue')).toBeNull());
  expect(jest.mocked(profileService.acceptPolicy).mock.calls[0][0]).toBe('user-1');
});

it('does not lock anyone out while the database has no record of consent yet', async () => {
  jest.mocked(profileService.getProfile).mockResolvedValue(onboardedProfile);
  await renderRouter('./src/app');
  expect(await screen.findByText(/^Good \w+, Ana$/)).toBeTruthy();
});

it('saves the version whose date is on the published policy', () => {
  const page: string = jest.requireActual('node:fs').readFileSync('docs/privacy.html', 'utf8');
  const date = new Date(`${policyVersion}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  expect(page).toContain(`In force from ${date}`);
  expect(page).not.toMatch(/draft|<mark>/i);
});
