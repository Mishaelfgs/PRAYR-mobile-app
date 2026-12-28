import { usePreventRemove } from 'expo-router';
import { useState } from 'react';

import { useGoBack } from '@/hooks/use-go-back';

/** Holds back every way of leaving while there are unsaved changes, until the person decides. */
export function useLeaveGuard(hasChanges: boolean) {
  const goBack = useGoBack();
  const [isLifted, setIsLifted] = useState(false);
  const [blocked, setBlocked] = useState<{ repeat: () => void } | null>(null);
  const lift = usePreventRemove(hasChanges && !isLifted, ({ repeat }) => setBlocked({ repeat }));

  return {
    isAsking: blocked !== null && !isLifted,
    stay: () => setBlocked(null),
    leave: () => {
      setIsLifted(true);
      blocked?.repeat();
    },
    /** Goes back without asking. Call once everything is saved. */
    finish: () => {
      setIsLifted(true);
      lift();
      goBack();
    },
  };
}
