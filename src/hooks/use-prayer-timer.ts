import { useEffect, useState } from 'react';

interface Running {
  /** Seconds from earlier stretches. */
  saved: number;
  startedAt: number | null;
}

/**
 * An optional count-up timer. It measures from a start time rather than counting ticks,
 * so it stays right while the phone is locked. It never affects whether a prayer counts.
 */
export function usePrayerTimer() {
  const [state, setState] = useState<Running>({ saved: 0, startedAt: null });
  const [used, setUsed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const isRunning = state.startedAt !== null;

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const elapsed = (at: number) =>
    Math.min(86_400, state.saved + (state.startedAt === null ? 0 : Math.max(0, Math.floor((at - state.startedAt) / 1000))));

  const start = () => {
    const at = Date.now();
    setUsed(true);
    setNow(at);
    setState((current) => (current.startedAt === null ? { ...current, startedAt: at } : current));
  };

  return {
    seconds: elapsed(now),
    used,
    isRunning,
    start,
    pause: () => {
      const at = Date.now();
      setNow(at);
      setState({ saved: elapsed(at), startedAt: null });
    },
    /** Carries on after the question, but never starts a timer nobody asked for. */
    resume: () => {
      if (used) start();
    },
  };
}

export type PrayerTimerState = ReturnType<typeof usePrayerTimer>;
