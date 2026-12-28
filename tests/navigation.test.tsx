import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import * as authService from '@/services/auth.service';
import * as profileService from '@/services/profile.service';
import * as prayerService from '@/services/prayer.service';
import { getStreak } from '@/services/session.service';
import { makeStreak } from './fixtures';
import type { Profile } from '@/types/database';

let mockSession: { user: { id: string } } | null = null;

// Only the network edge is replaced; routing, forms and state are the real app.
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
jest.mock('@/services/auth.service');
jest.mock('@/services/profile.service');
jest.mock('@/services/prayer.service');
jest.mock('@/services/session.service');

const profile: Profile = {
  id: 'user-1',
  full_name: 'Ana Silva',
  email: 'ana@example.com',
  avatar_url: null,
  timezone: 'UTC',
  prayer_times: [],
  onboarding_step: 0,
  onboarding_completed: false,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getStreak).mockResolvedValue(makeStreak());
  mockSession = { user: { id: 'user-1' } };
  jest.mocked(prayerService.listPrayerRequests).mockResolvedValue([]);
});

it('asks a signed-out person to log in, and checks the form first', async () => {
  mockSession = null;
  await renderRouter('./src/app');

  await fireEvent.press(await screen.findByRole('button', { name: 'Log in' }));
  expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
  expect(authService.signIn).not.toHaveBeenCalled();
});

it('explains a wrong password', async () => {
  mockSession = null;
  jest.mocked(authService.signIn).mockRejectedValue({ code: 'invalid_credentials' });
  await renderRouter('./src/app');

  await fireEvent.changeText(await screen.findByLabelText('Email'), ' ana@example.com ');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'wrong');
  await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByText("That email and password don't match. Please try again.")).toBeTruthy();
  expect(authService.signIn).toHaveBeenCalledWith('ana@example.com', 'wrong');
});

it('opens onboarding for a new account and saves each step', async () => {
  jest.mocked(profileService.getProfile).mockResolvedValue(profile);
  jest.mocked(profileService.updateProfile).mockResolvedValue({ ...profile, onboarding_step: 1 });
  await renderRouter('./src/app');

  await fireEvent.press(await screen.findByText('Get Started'));
  expect(await screen.findByText('When do you usually prefer to pray?')).toBeTruthy();
  expect(profileService.updateProfile).toHaveBeenCalledWith('user-1', { onboarding_step: 1 });
});

it('stays on the step when saving fails', async () => {
  jest.mocked(profileService.getProfile).mockResolvedValue({ ...profile, onboarding_step: 4 });
  jest.mocked(profileService.updateProfile).mockRejectedValue(new TypeError('Network request failed'));
  await renderRouter('./src/app');

  await fireEvent.press(await screen.findByText('Enter PRAYR'));
  expect(await screen.findByText(/couldn't reach PRAYR/)).toBeTruthy();
  expect(screen.getByText('Your prayer journey starts here.')).toBeTruthy();
});

it('skips onboarding once completed', async () => {
  jest.mocked(profileService.getProfile).mockResolvedValue({ ...profile, onboarding_completed: true });
  await renderRouter('./src/app');

  expect(await screen.findByText(/^Good \w+, Ana$/)).toBeTruthy();
  await waitFor(() => expect(screen.getByText('Nothing here yet.')).toBeTruthy());
  expect(screen.queryByText('Get Started')).toBeNull();
});

it('does not call the prayer list empty when it failed to load', async () => {
  jest.mocked(profileService.getProfile).mockResolvedValue({ ...profile, onboarding_completed: true });
  jest.mocked(prayerService.listPrayerRequests).mockRejectedValue({ code: '42501', message: 'secret detail' });
  await renderRouter('./src/app', { initialUrl: '/prayers' });

  expect(await screen.findByText('Something went wrong. Please try again.', {}, { timeout: 20000 })).toBeTruthy();
  expect(screen.queryByText('Nothing here yet.')).toBeNull();
});

it('takes a newly confirmed email on to onboarding', async () => {
  jest.mocked(profileService.getProfile).mockResolvedValue(profile);
  jest.mocked(authService.exchangeCode).mockResolvedValue(undefined);
  await renderRouter('./src/app', { initialUrl: '/auth-callback?code=abc' });

  expect(await screen.findByText('Make room for prayer.')).toBeTruthy();
  expect(authService.exchangeCode).toHaveBeenCalledWith('abc');
});

it('explains an expired link and leads back to log in', async () => {
  mockSession = null;
  await renderRouter('./src/app', { initialUrl: '/reset-password?error_code=otp_expired' });

  expect(await screen.findByText('This link has expired. Please request a new one.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Continue'));
  expect(await screen.findByText('Welcome to PRAYR')).toBeTruthy();
});

it('does not call a confirmation link broken when it opens in another browser', async () => {
  mockSession = null;
  jest.mocked(authService.exchangeCode).mockRejectedValue({ code: 'pkce_code_verifier_not_found' });
  await renderRouter('./src/app', { initialUrl: '/auth-callback?code=abc' });

  expect(await screen.findByText('Your email should be confirmed now. Log in to continue.')).toBeTruthy();
  expect(screen.queryByText("That link didn't work")).toBeNull();
  await fireEvent.press(screen.getByText('Continue'));
  expect(await screen.findByText('Welcome to PRAYR')).toBeTruthy();
});
