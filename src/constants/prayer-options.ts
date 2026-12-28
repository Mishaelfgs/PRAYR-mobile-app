import type { PrayerPriority, PrayerStatus, PrayerTime } from '@/types/database';

export const prayerTimes: readonly { value: PrayerTime; label: string; reminder?: string }[] = [
  { value: 'early_morning', label: 'Early Morning', reminder: '05:00' },
  { value: 'morning', label: 'Morning', reminder: '08:00' },
  { value: 'afternoon', label: 'Afternoon', reminder: '13:00' },
  { value: 'evening', label: 'Evening', reminder: '18:00' },
  { value: 'night', label: 'Night', reminder: '21:00' },
  { value: 'multiple', label: 'Multiple times daily' },
];

export const categories = [
  'Family',
  'Career',
  'Education',
  'Health',
  'Finances',
  'Relationships',
  'Spiritual Growth',
  'Personal Development',
  'Gratitude',
  'Others',
] as const;

export const priorities: readonly { value: PrayerPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
];

export const statuses: readonly { value: PrayerStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'answered', label: 'Answered' },
  { value: 'archived', label: 'Archived' },
];

export const moods = ['Grateful', 'Peaceful', 'Joyful', 'Hopeful', 'Reflective', 'Anxious', 'Heavy'] as const;

/** Streaks worth marking. */
export const milestones = [1, 3, 7, 14, 30, 60, 100, 180, 365] as const;

/** Keeps weekday reminders, scheduled once per day each, within the 64 iOS allows an app. */
export const MAX_REMINDERS = 8;

/** Hourly from 4 am to 11 pm, as 24-hour "HH:mm". */
export const reminderHours = Array.from({ length: 20 }, (_, index) => `${String(index + 4).padStart(2, '0')}:00`);

/** Suggested reminder times for the chosen parts of the day. */
export function suggestedReminders(chosen: readonly PrayerTime[]): string[] {
  const times = prayerTimes.flatMap(({ value, reminder }) => (reminder && chosen.includes(value) ? [reminder] : []));
  if (times.length > 0) return times;
  return chosen.includes('multiple') ? ['08:00', '13:00', '21:00'] : ['08:00'];
}

/** "07:00" or "07:00:00" to "7:00 am". */
export function formatTime(time: string): string {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
}
