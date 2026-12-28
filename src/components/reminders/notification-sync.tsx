import { useRouter, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';

import { usePrayerRequests } from '@/hooks/use-prayer-requests';
import { useNotificationPermission, useNotificationPreferences } from '@/hooks/use-reminders';
import { useStreak } from '@/hooks/use-streak';
import { onNotificationOpened, replaceSchedule } from '@/lib/notifications';
import { planNotifications } from '@/utils/reminder-plan';

/** Keeps what the phone has scheduled in step with the person's choices, streak and prayers. */
export function NotificationSync() {
  const router = useRouter();
  const { data: preferences } = useNotificationPreferences();
  const { data: streak } = useStreak();
  const { data: requests } = usePrayerRequests();
  const { data: permission } = useNotificationPermission();
  const scheduled = useRef<string | null>(null);

  useEffect(() => {
    // Until everything is known, what is already scheduled stays as it is.
    if (!preferences || !streak || !requests || !permission) return;
    const plan = planNotifications(preferences, streak, requests, Date.now());
    const key = JSON.stringify([permission, plan]);
    if (key === scheduled.current) return;
    scheduled.current = key;
    replaceSchedule(plan).catch(() => {
      scheduled.current = null;
      console.warn('Could not schedule reminders');
    });
  }, [preferences, streak, requests, permission]);

  // One account's reminders must not carry on after it logs out.
  useEffect(() => () => void replaceSchedule([]).catch(() => undefined), []);

  useEffect(() => onNotificationOpened((url) => router.navigate(url as Href)), [router]);

  return null;
}
