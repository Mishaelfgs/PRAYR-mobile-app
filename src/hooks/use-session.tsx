import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { deleteCache, keepCacheSaved, restoreCache } from '@/lib/offline-cache';
import { readSavedSession } from '@/lib/saved-session';
import { supabase } from '@/lib/supabase';

/** undefined while the saved session is being read from the device. */
const SessionContext = createContext<Session | null | undefined>(undefined);

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const queryClient = useQueryClient();

  useEffect(() => {
    let userId: string | undefined;
    let stopSaving = () => {};
    let steps: Promise<unknown> = Promise.resolve();
    // One at a time, so a saved copy is always loaded for the person it belongs to.
    const next = (step: () => Promise<void>) => {
      steps = steps.then(step).catch(() => undefined);
    };

    const show = async (session: Session | null) => {
      const nextUser = session?.user.id;
      if (nextUser !== userId) {
        stopSaving();
        stopSaving = () => {};
        // One person's prayers must never appear under the next account on this phone.
        if (userId) {
          queryClient.clear();
          await deleteCache(userId);
        }
        userId = nextUser;
        if (nextUser) {
          await restoreCache(queryClient, nextUser);
          stopSaving = keepCacheSaved(queryClient, nextUser);
        }
      }
      setSession(session);
    };

    // Shown at once: without a connection, Supabase takes half a minute to answer.
    next(async () => {
      const saved = await readSavedSession();
      if (saved) await show(saved);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) =>
      next(async () => {
        if (event === 'INITIAL_SESSION' && !session && (await readSavedSession())) return;
        await show(session);
      }),
    );
    return () => {
      stopSaving();
      data.subscription.unsubscribe();
    };
  }, [queryClient]);

  return <SessionContext value={session}>{children}</SessionContext>;
}

export const useSession = () => use(SessionContext);
