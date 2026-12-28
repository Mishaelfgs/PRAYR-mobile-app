import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { usePendingPrayers, useSendPendingPrayers } from '@/hooks/use-streak';

/** Says plainly when prayers have not been recorded yet, or when what is shown may be out of date. */
export function ConnectionNotice() {
  const isOnline = useSyncExternalStore((onChange) => onlineManager.subscribe(onChange), () => onlineManager.isOnline());
  const { data: pending = [] } = usePendingPrayers();
  const send = useSendPendingPrayers();
  if (pending.length > 0) {
    return (
      <>
        <Notice
          message={
            pending.length === 1
              ? "1 prayer is waiting to be sent. It isn't in your history or streak yet."
              : `${pending.length} prayers are waiting to be sent. They aren't in your history or streak yet.`
          }
        />
        <Button label="Send now" variant="secondary" loading={send.isPending} onPress={() => send.mutate()} />
      </>
    );
  }
  return isOnline ? null : <Notice message="You're offline. This is what was last saved on this phone." />;
}
