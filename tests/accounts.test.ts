import { suggestedReminders } from '@/constants/prayer-options';
import { prayerRequestSchema, resetPasswordSchema, signupSchema } from '@/lib/validation';
import { friendlyError } from '@/utils/friendly-error';

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({
  AESEncryptionKey: {
    generate: jest.fn(async () => ({ encoded: async () => 'aa' })),
    import: jest.fn(async () => ({})),
  },
  AESSealedData: { fromCombined: (value: string) => value },
  aesEncryptAsync: async (bytes: Uint8Array) => ({
    combined: async () => `sealed:${btoa(String.fromCharCode(...bytes))}`,
  }),
  aesDecryptAsync: async (value: string) => {
    if (!value.startsWith('sealed:')) throw new Error('bad tag');
    return Uint8Array.from(atob(value.slice(7)), (char) => char.charCodeAt(0));
  },
}));

describe('forms', () => {
  it('trims names and emails, and requires a longer password', () => {
    const valid = { fullName: ' Ana ', email: ' ana@example.com ', password: 'long enough', isAdult: true, agrees: true };
    expect(signupSchema.parse(valid)).toMatchObject({ fullName: 'Ana', email: 'ana@example.com' });
    expect(signupSchema.safeParse({ ...valid, password: 'short' }).success).toBe(false);
  });

  it('requires matching new passwords', () => {
    expect(resetPasswordSchema.safeParse({ password: 'long enough', confirmation: 'different' }).success).toBe(false);
  });

  it('refuses a blank prayer title', () => {
    expect(prayerRequestSchema.safeParse({ title: '  ', description: '', category: 'Others' }).success).toBe(false);
  });
});

it('suggests reminders from preferred times', () => {
  expect(suggestedReminders(['night', 'morning'])).toEqual(['08:00', '21:00']);
  expect(suggestedReminders(['multiple'])).toHaveLength(3);
  expect(suggestedReminders([])).toEqual(['08:00']);
});

it('never shows raw error details', () => {
  expect(friendlyError({ message: 'relation "prayer_requests" ...' })).toBe('Something went wrong. Please try again.');
  expect(friendlyError(undefined)).toBe('Something went wrong. Please try again.');
});

describe('session storage', () => {
  const { sessionStorage } = jest.requireActual<typeof import('@/lib/session-storage')>('@/lib/session-storage');
  const AsyncStorage = jest.requireMock('@react-native-async-storage/async-storage');
  const SecureStore = jest.requireMock('expo-secure-store');

  it('never writes the session in plain text, and makes one key for simultaneous writes', async () => {
    await Promise.all([sessionStorage.setItem('a', 'tökén'), sessionStorage.setItem('b', 'other')]);
    expect(await AsyncStorage.getItem('a')).not.toContain('tökén');
    expect(await sessionStorage.getItem('a')).toBe('tökén');
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(1);
  });

  it('forgets a session it can no longer decrypt', async () => {
    await AsyncStorage.setItem('a', 'garbage');
    expect(await sessionStorage.getItem('a')).toBeNull();
    expect(await AsyncStorage.getItem('a')).toBeNull();
  });
});
