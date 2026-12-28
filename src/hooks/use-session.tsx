import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useRef, useState, type PropsWithChildren } from 'react';

import { supabase } from '@/lib/supabase';

/** undefined while the saved session is being read from the device. */
const SessionContext = createContext<Session | null | undefined>(undefined);

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const queryClient = useQueryClient();
  const userId = useRef<string | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      // One person's prayers must never appear under the next account on this phone.
      if (userId.current && userId.current !== next?.user.id) queryClient.clear();
      userId.current = next?.user.id;
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <SessionContext value={session}>{children}</SessionContext>;
}

export const useSession = () => use(SessionContext);
