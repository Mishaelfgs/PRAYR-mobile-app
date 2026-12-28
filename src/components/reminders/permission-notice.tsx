import { Linking } from 'react-native';

import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { useNotificationPermission, useRequestNotificationPermission } from '@/hooks/use-reminders';

/** Explains why reminders would not appear, and offers the way to fix it. */
export function PermissionNotice() {
  const { data: permission } = useNotificationPermission();
  const request = useRequestNotificationPermission();
  if (permission === 'unsupported') return <Notice message="Reminders only work in the phone app, not in this preview." />;
  if (permission === 'undetermined') {
    return (
      <>
        <Notice message="Your phone hasn't been asked to allow PRAYR's reminders yet." />
        <Button label="Allow reminders" variant="secondary" loading={request.isPending} onPress={() => request.mutate()} />
      </>
    );
  }
  if (permission === 'denied') {
    return (
      <>
        <Notice message="Notifications are turned off for PRAYR in your phone's settings, so reminders won't appear." />
        <Button label="Open phone settings" variant="secondary" onPress={() => void Linking.openSettings()} />
      </>
    );
  }
  return null;
}
