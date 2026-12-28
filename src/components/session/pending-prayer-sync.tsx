import { focusManager, onlineManager } from '@tanstack/react-query';
import { useEffect } from 'react';

import { usePendingPrayers, useSendPendingPrayers } from '@/hooks/use-streak';

const RETRY_MS = 30_000;

/** Sends prayers kept on this phone as soon as it can. */
export function PendingPrayerSync() {
  const { data: pending } = usePendingPrayers();
  const { mutate: send } = useSendPendingPrayers();
  const count = pending?.length ?? 0;

  useEffect(() => {
    if (count === 0) return;
    const attempt = () => send();
    attempt();
    const stopOnline = onlineManager.subscribe((online) => {
      if (online) attempt();
    });
    const stopFocus = focusManager.subscribe((focused) => {
      if (focused) attempt();
    });
    // A phone can wrongly report that it is offline, so its word is not relied on.
    const timer = setInterval(attempt, RETRY_MS);
    return () => {
      stopOnline();
      stopFocus();
      clearInterval(timer);
    };
  }, [count, send]);

  return null;
}
