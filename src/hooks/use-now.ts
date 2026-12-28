import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** The device time, updated every second while the screen is open. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const timer = setInterval(() => setNow(Date.now()), 1000);
      return () => clearInterval(timer);
    }, []),
  );
  return now;
}
