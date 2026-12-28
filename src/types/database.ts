/**
 * Mirrors supabase/migrations. Once a project is linked, regenerate with:
 * npx supabase gen types typescript --linked
 */
type Table<Row, Insert, Update> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };

export type PrayerTime = 'early_morning' | 'morning' | 'afternoon' | 'evening' | 'night' | 'multiple';
export type ReminderFrequency = 'daily' | 'weekdays' | 'weekends';

export type Profile = {
  id: string;
  full_name: string;
  email: string | null;
  avatar_url: string | null;
  timezone: string;
  prayer_times: PrayerTime[];
  onboarding_step: number;
  onboarding_completed: boolean;
  /** Missing when read before the database had it. Null when the person has not agreed yet. */
  policy_accepted_at?: string | null;
  policy_version?: string | null;
  created_at: string;
  updated_at: string;
};
export type ProfileUpdate = Partial<
  Pick<Profile, 'full_name' | 'avatar_url' | 'timezone' | 'prayer_times' | 'onboarding_step' | 'onboarding_completed'>
>;

export type PrayerPriority = 'low' | 'normal' | 'high';
export type PrayerStatus = 'active' | 'answered' | 'archived';

export type PrayerRequest = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  priority: PrayerPriority;
  status: PrayerStatus;
  scripture_reference: string | null;
  last_prayed_at: string | null;
  created_at: string;
  updated_at: string;
};
export type PrayerRequestInsert = Pick<PrayerRequest, 'title'> &
  Partial<Pick<PrayerRequest, 'id' | 'description' | 'category' | 'priority' | 'status' | 'scripture_reference'>>;

export type PrayerRequestUpdate = Partial<Omit<PrayerRequestInsert, 'id'>>;

export type AnsweredPrayer = {
  id: string;
  user_id: string;
  prayer_request_id: string | null;
  title: string;
  testimony: string;
  answered_at: string;
  created_at: string;
};
export type JournalEntry = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  mood: string | null;
  prayer_request_id: string | null;
  /** The day it is about, as "YYYY-MM-DD". */
  entry_date: string;
  created_at: string;
  updated_at: string;
};
export type JournalDetails = Pick<JournalEntry, 'title' | 'content' | 'mood' | 'prayer_request_id' | 'entry_date'>;

export type ActivityDay = { day: string; count: number };

export type Testimony = Pick<AnsweredPrayer, 'title' | 'testimony' | 'answered_at'>;

export type PrayerSession = {
  id: string;
  user_id: string;
  prayer_request_id: string | null;
  client_event_id: string;
  completed_at: string;
  duration_seconds: number | null;
  notes: string | null;
  /** The streak this prayer reached, or null when it was recorded without counting. */
  streak_count: number | null;
  created_at: string;
};

export type Streak = {
  current: number;
  longest: number;
  total_periods: number;
  last_completed_at: string | null;
  expires_at: string | null;
  next_counts_at: string | null;
  is_active: boolean;
  server_now: string;
};

export type NotificationPreferences = {
  id: string;
  user_id: string;
  enabled: boolean;
  reminder_times: string[];
  frequency: ReminderFrequency;
  streak_alerts: boolean;
  prayer_request_reminders: boolean;
  timezone: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, never, ProfileUpdate>;
      prayer_requests: Table<PrayerRequest, PrayerRequestInsert, PrayerRequestUpdate>;
      answered_prayers: Table<AnsweredPrayer, Testimony & { prayer_request_id: string }, Partial<Testimony>>;
      prayer_journal: Table<JournalEntry, JournalDetails & { id: string }, Partial<JournalDetails>>;
      prayer_sessions: Table<PrayerSession, never, never>;
      notification_preferences: Table<
        NotificationPreferences,
        never,
        Partial<Omit<NotificationPreferences, 'id' | 'user_id' | 'updated_at'>>
      >;
    };
    Views: Record<never, never>;
    Functions: {
      save_reminders: {
        Args: { p_enabled: boolean; p_times: string[]; p_frequency: ReminderFrequency; p_timezone: string };
        Returns: undefined;
      };
      record_prayer: {
        Args: { p_client_event_id: string; p_prayer_request_id: string | null; p_duration_seconds: number | null };
        Returns: { counted: boolean; streak: Streak };
      };
      get_streak: { Args: Record<never, never>; Returns: Streak };
      search_journal: {
        Args: { p_search: string; p_from: string | null; p_to: string | null; p_offset: number };
        Returns: JournalEntry[];
      };
      get_activity: { Args: { p_timezone: string }; Returns: ActivityDay[] };
      list_timezones: { Args: Record<never, never>; Returns: string[] };
      accept_policy: { Args: { p_version: string }; Returns: undefined };
      delete_account: { Args: Record<never, never>; Returns: undefined };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
