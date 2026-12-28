import '@/lib/crypto-polyfill';

import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { sessionKey } from '@/lib/saved-session';
import { sessionStorage } from '@/lib/session-storage';
import type { Database } from '@/types/database';

// Both values are public by design; row level security is what protects data.
// The service-role key must never appear in this app.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(url && publishableKey);
export const isGoogleSignInEnabled = process.env.EXPO_PUBLIC_GOOGLE_SIGN_IN === 'true';

// createClient rejects empty strings. The placeholders are never contacted: the
// app shows a setup screen instead when configuration is missing.
export const supabase = createClient<Database>(url || 'http://localhost', publishableKey || 'not-configured', {
  auth: {
    storage: sessionStorage,
    storageKey: sessionKey,
    flowType: 'pkce',
    autoRefreshToken: isSupabaseConfigured,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

if (isSupabaseConfigured && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
