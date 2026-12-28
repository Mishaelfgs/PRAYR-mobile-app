import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Device-only preferences. AsyncStorage is unencrypted, so auth tokens and
 * private prayer content must not be written through this module.
 */
export type ThemePreference = 'system' | 'light' | 'dark';

export interface LocalPreferences {
  theme: ThemePreference;
}

export const defaultPreferences: LocalPreferences = { theme: 'system' };

const KEY = 'prayr.preferences.v1';

export function parsePreferences(raw: string | null): LocalPreferences {
  if (!raw) return defaultPreferences;
  try {
    const value = JSON.parse(raw) as Partial<LocalPreferences> | null;
    return {
      theme: value?.theme === 'light' || value?.theme === 'dark' ? value.theme : 'system',
    };
  } catch {
    return defaultPreferences;
  }
}

export async function loadPreferences(): Promise<LocalPreferences> {
  try {
    return parsePreferences(await AsyncStorage.getItem(KEY));
  } catch {
    return defaultPreferences;
  }
}

export async function savePreferences(preferences: LocalPreferences): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(preferences));
}
