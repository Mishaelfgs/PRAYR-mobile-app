import type { Session } from '@supabase/supabase-js';

import { sessionStorage } from '@/lib/session-storage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;

/** The name Supabase uses by default, spelled out so it can be read here too. */
export const sessionKey = url ? `sb-${new URL(url).hostname.split('.')[0]}-auth-token` : 'not-configured';

/**
 * The session kept on this phone. Supabase reports no session while an old one cannot be
 * renewed for lack of a connection, yet keeps it here, and removes it only once it is refused.
 */
export async function readSavedSession(): Promise<Session | null> {
  try {
    const session = JSON.parse((await sessionStorage.getItem(sessionKey)) ?? 'null') as Session | null;
    return session?.refresh_token && session.user?.id ? session : null;
  } catch {
    return null;
  }
}
