import { supabase } from '@/lib/supabase';
import type { NotificationPreferences, ReminderFrequency } from '@/types/database';

export async function getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();
  if (error) throw error;
  return data;
}

export interface ReminderChoices {
  enabled: boolean;
  /** 24-hour local times, such as "07:00". */
  times: string[];
  frequency: ReminderFrequency;
  timezone: string;
}

export async function saveReminders({ enabled, times, frequency, timezone }: ReminderChoices) {
  const { error } = await supabase.rpc('save_reminders', {
    p_enabled: enabled,
    p_times: times,
    p_frequency: frequency,
    p_timezone: timezone,
  });
  if (error) throw error;
}

export async function listTimezones(): Promise<string[]> {
  const { data, error } = await supabase.rpc('list_timezones');
  if (error) throw error;
  return data;
}

export type NotificationChoices = Partial<Pick<NotificationPreferences, 'streak_alerts' | 'prayer_request_reminders'>>;

export async function updateNotificationChoices(userId: string, choices: NotificationChoices) {
  const { error } = await supabase
    .from('notification_preferences')
    .update(choices)
    .eq('user_id', userId)
    .select('id')
    .single();
  if (error) throw error;
}
