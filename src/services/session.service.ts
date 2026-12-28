import { supabase } from '@/lib/supabase';
import type { ActivityDay, PrayerSession, Streak } from '@/types/database';

/** clockOffset corrects this device's clock, so the countdown follows the server's. */
export type StreakReading = Streak & { clockOffset: number };

const read = (streak: Streak): StreakReading => ({
  ...streak,
  clockOffset: Date.parse(streak.server_now) - Date.now(),
});

export async function getStreak(): Promise<StreakReading> {
  const { data, error } = await supabase.rpc('get_streak');
  if (error) throw error;
  return read(data);
}

export interface Completion {
  /** Made once per prayer, so sending it again cannot record it twice. */
  eventId: string;
  requestId: string | null;
  /** Only when the timer was used. */
  seconds: number | null;
}

/** Call only after the person has confirmed that they prayed. The server decides the time. */
export async function recordPrayer({ eventId, requestId, seconds }: Completion) {
  const { data, error } = await supabase.rpc('record_prayer', {
    p_client_event_id: eventId,
    p_prayer_request_id: requestId,
    p_duration_seconds: seconds,
  });
  if (error) throw error;
  return { counted: data.counted, streak: read(data.streak) };
}

export const SESSIONS_PER_PAGE = 30;

export async function listSessions(page: number): Promise<PrayerSession[]> {
  const from = page * SESSIONS_PER_PAGE;
  const { data, error } = await supabase
    .from('prayer_sessions')
    .select('*')
    .order('completed_at', { ascending: false })
    .order('id')
    .range(from, from + SESSIONS_PER_PAGE - 1);
  if (error) throw error;
  return data;
}

export async function countSessions(): Promise<number> {
  const { count, error } = await supabase.from('prayer_sessions').select('id', { count: 'exact', head: true });
  if (error) throw error;
  return count ?? 0;
}

/** Every day with a prayer, using this phone's calendar. */
export async function getActivity(): Promise<ActivityDay[]> {
  const { data, error } = await supabase.rpc('get_activity', {
    p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  });
  if (error) throw error;
  return data;
}
