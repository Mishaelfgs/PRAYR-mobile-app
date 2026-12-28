import type { StreakReading } from '@/services/session.service';

/** 45930 seconds as "12h 45m 30s". */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 3600)}h ${Math.floor((total % 3600) / 60)}m ${total % 60}s`;
}

/** 95 seconds as "1:35", for the prayer timer. */
export function formatTimer(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

/** What the last reading from the server means at this moment. */
export function streakAt(streak: StreakReading, deviceNow: number) {
  const now = deviceNow + streak.clockOffset;
  const remaining = streak.expires_at ? Date.parse(streak.expires_at) - now : 0;
  const isActive = streak.is_active && remaining > 0;
  return {
    isActive,
    current: isActive ? streak.current : 0,
    remaining: isActive ? remaining : 0,
    hasEnded: !isActive && streak.last_completed_at !== null,
    canGrow: !streak.next_counts_at || Date.parse(streak.next_counts_at) <= now,
  };
}
