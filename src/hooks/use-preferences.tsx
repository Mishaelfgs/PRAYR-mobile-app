import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { loadPreferences, savePreferences, type LocalPreferences } from '@/lib/storage';

interface PreferencesContextValue {
  preferences: LocalPreferences;
  updatePreferences: (change: Partial<LocalPreferences>) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/** Renders nothing until preferences load; the splash screen covers the gap. */
export function PreferencesProvider({ children }: PropsWithChildren) {
  const [preferences, setPreferences] = useState<LocalPreferences | null>(null);

  useEffect(() => {
    void loadPreferences().then(setPreferences);
  }, []);

  if (!preferences) return null;

  const updatePreferences = (change: Partial<LocalPreferences>) => {
    const next = { ...preferences, ...change };
    setPreferences(next);
    savePreferences(next).catch(() => {
      // The choice still applies for this session; it just won't survive a restart.
      console.warn('Could not save device preferences');
    });
  };

  return <PreferencesContext value={{ preferences, updatePreferences }}>{children}</PreferencesContext>;
}

export function usePreferences() {
  const value = use(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider');
  return value;
}
