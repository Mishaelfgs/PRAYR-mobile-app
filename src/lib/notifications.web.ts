import type { PlannedNotification } from '@/utils/reminder-plan';

// The browser preview cannot schedule notifications. The app says so rather than pretending.
export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export const getPermission = async (): Promise<NotificationPermission> => 'unsupported';
export const requestPermission = getPermission;
export const replaceSchedule = async (_plan: readonly PlannedNotification[]): Promise<void> => undefined;
export const onNotificationOpened = (_open: (url: string) => void) => () => undefined;
