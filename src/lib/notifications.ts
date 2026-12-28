import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import type { PlannedNotification, PlannedTrigger } from '@/utils/reminder-plan';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function read(status: Notifications.NotificationPermissionsStatus): NotificationPermission {
  if (status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return status.canAskAgain ? 'undetermined' : 'denied';
}

export async function getPermission(): Promise<NotificationPermission> {
  return read(await Notifications.getPermissionsAsync());
}

/** Shows the system prompt if it can still be shown. */
export async function requestPermission(): Promise<NotificationPermission> {
  // Android 13 and later only asks once a channel exists.
  await ensureChannel();
  return read(await Notifications.requestPermissionsAsync());
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Prayer reminders',
    importance: AndroidImportance.DEFAULT,
  });
}

function toTrigger(trigger: PlannedTrigger): Notifications.NotificationTriggerInput {
  const types = Notifications.SchedulableTriggerInputTypes;
  switch (trigger.kind) {
    case 'daily':
      return { type: types.DAILY, channelId: CHANNEL, hour: trigger.hour, minute: trigger.minute };
    case 'weekly':
      return { type: types.WEEKLY, channelId: CHANNEL, weekday: trigger.weekday, hour: trigger.hour, minute: trigger.minute };
    case 'date':
      return { type: types.DATE, channelId: CHANNEL, date: trigger.at };
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Replaces everything scheduled. Calls run one after another, so the latest plan always wins. */
export function replaceSchedule(plan: readonly PlannedNotification[]): Promise<void> {
  const run = queue.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (plan.length === 0 || (await getPermission()) !== 'granted') return;
    await ensureChannel();
    for (const { body, url, trigger } of plan) {
      await Notifications.scheduleNotificationAsync({ content: { title: 'PRAYR', body, data: { url } }, trigger: toTrigger(trigger) });
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Calls back with the link of a tapped notification, including one that opened the app. */
export function onNotificationOpened(open: (url: string) => void): () => void {
  const handle = (response: Notifications.NotificationResponse | null) => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url !== 'string') return;
    Notifications.clearLastNotificationResponse();
    open(url);
  };
  handle(Notifications.getLastNotificationResponse());
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  return () => subscription.remove();
}
