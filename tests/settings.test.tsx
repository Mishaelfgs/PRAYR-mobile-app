import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import * as notifications from '@/lib/notifications';
import * as authService from '@/services/auth.service';
import * as notificationService from '@/services/notification.service';
import * as prayerService from '@/services/prayer.service';
import * as profileService from '@/services/profile.service';
import * as sessionService from '@/services/session.service';
import type { NotificationPreferences } from '@/types/database';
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
jest.mock('@/lib/notifications', () => ({
  getPermission: jest.fn(),
  requestPermission: jest.fn(),
  replaceSchedule: jest.fn(),
  onNotificationOpened: () => () => undefined,
}));
jest.mock('@/services/auth.service');
jest.mock('@/services/profile.service');
jest.mock('@/services/prayer.service');
jest.mock('@/services/session.service');
jest.mock('@/services/notification.service');

const phone = jest.mocked(notifications);
let preferences: NotificationPreferences;
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const lastPlan = () => phone.replaceSchedule.mock.calls.at(-1)![0];

beforeEach(() => {
  // Not reset: that would also empty React Native's own stand-in for Switch.
  jest.clearAllMocks();
  preferences = {
    id: 'n1', user_id: 'user-1', enabled: true, reminder_times: ['07:00:00'], frequency: 'daily',
    streak_alerts: false, prayer_request_reminders: false, timezone: 'UTC', updated_at: '2026-01-01T00:00:00Z',
  };
  phone.getPermission.mockResolvedValue('granted');
  phone.requestPermission.mockResolvedValue('granted');
  phone.replaceSchedule.mockResolvedValue(undefined);
  jest.mocked(profileService.getProfile).mockResolvedValue(onboardedProfile);
  jest.mocked(prayerService.listPrayerRequests).mockResolvedValue([makeRequest()]);
  jest.mocked(sessionService.getStreak).mockResolvedValue(activeStreak(2, 1));
  const service = jest.mocked(notificationService);
  service.getNotificationPreferences.mockImplementation(async () => preferences);
  service.saveReminders.mockImplementation(async ({ enabled, times, frequency, timezone }) => {
    preferences = { ...preferences, enabled, reminder_times: times.map((time) => `${time}:00`), frequency, timezone };
  });
  service.updateNotificationChoices.mockImplementation(async (_id, choices) => {
    preferences = { ...preferences, ...choices };
  });
});

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });

it('schedules saved reminders on opening, and again when they change', async () => {
  await open('/settings/reminders');
  await waitFor(() => expect(lastPlan()).toHaveLength(1));
  await fireEvent.press(await screen.findByText('9:00 pm'));
  await press('Save reminders');
  await waitFor(() => expect(lastPlan()).toHaveLength(2));
  expect(phone.requestPermission).toHaveBeenCalled();
  expect(jest.mocked(notificationService.saveReminders).mock.calls[0][0]).toEqual({
    enabled: true, times: ['07:00', '21:00'], frequency: 'daily', timezone: 'UTC',
  });
});

it('clears the schedule when reminders are turned off, without asking permission', async () => {
  await open('/settings/reminders');
  await fireEvent(await screen.findByLabelText('Remind me to pray'), 'valueChange', false);
  await press('Save reminders');
  await waitFor(() => expect(lastPlan()).toEqual([]));
  expect(phone.requestPermission).not.toHaveBeenCalled();
});

it('names prayers on the lock screen only after that is switched on', async () => {
  await open('/settings/reminders');
  await waitFor(() => expect(phone.replaceSchedule).toHaveBeenCalled());
  expect(JSON.stringify(phone.replaceSchedule.mock.calls)).not.toContain('My exams');
  await fireEvent(await screen.findByLabelText('Name a prayer in my first reminder'), 'valueChange', true);
  await waitFor(() => expect(JSON.stringify(lastPlan())).toContain('My exams'));
});

it('says when the phone is blocking reminders', async () => {
  phone.getPermission.mockResolvedValue('denied');
  await open('/settings/reminders');
  expect(await screen.findByText('Open phone settings')).toBeTruthy();
});

it('changes the name and preferred times', async () => {
  jest.mocked(profileService.updateProfile).mockResolvedValue({ ...onboardedProfile, full_name: 'Ana Lima' });
  await open('/settings/profile');
  await fireEvent.changeText(await screen.findByLabelText('Name'), ' Ana Lima ');
  await fireEvent.press(screen.getByText('Evening'));
  await press('Save changes');
  await waitFor(() =>
    expect(profileService.updateProfile).toHaveBeenCalledWith('user-1', { full_name: 'Ana Lima', prayer_times: ['evening'] }),
  );
});

it('needs the current password to set a new one', async () => {
  jest.mocked(authService.changePassword).mockRejectedValue({ code: 'invalid_credentials' });
  await open('/settings/password');
  await fireEvent.changeText(await screen.findByLabelText('Current password'), 'wrong');
  await fireEvent.changeText(screen.getByLabelText('New password'), 'long-enough');
  await fireEvent.changeText(screen.getByLabelText('Repeat new password'), 'different');
  await press('Save password');
  expect(await screen.findByText("These passwords don't match.")).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Repeat new password'), 'long-enough');
  await press('Save password');
  expect(await screen.findByText("Your current password isn't right. Please try again.")).toBeTruthy();
  expect(authService.changePassword).toHaveBeenCalledWith('ana@example.com', 'wrong', 'long-enough');
});
