import { BackButton } from '@/components/common/back-button';
import { Notice } from '@/components/common/notice';
import { SwitchRow } from '@/components/common/switch-row';
import { PermissionNotice } from '@/components/reminders/permission-notice';
import { RemindersForm } from '@/components/reminders/reminders-form';
import { useGoBack } from '@/hooks/use-go-back';
import { useProfile } from '@/hooks/use-profile';
import { useNotificationPreferences, useUpdateNotificationChoices } from '@/hooks/use-reminders';
import { friendlyError } from '@/utils/friendly-error';

export default function RemindersScreen() {
  const goBack = useGoBack();
  const { data: profile } = useProfile();
  const { data: preferences } = useNotificationPreferences();
  const update = useUpdateNotificationChoices();
  if (!profile) return null;
  return (
    <RemindersForm
      profile={profile}
      header={<BackButton />}
      title="Reminders"
      subtitle="Choose when you'd like to be reminded to pray."
      saveLabel="Save reminders"
      onSaved={goBack}>
      <PermissionNotice />
      {preferences ? (
        <>
          <SwitchRow
            label="Streak alerts"
            hint="A nudge about two hours before your streak ends. Never during the night."
            value={preferences.streak_alerts}
            disabled={update.isPending}
            onChange={(value) => update.mutate({ streak_alerts: value })}
          />
          <SwitchRow
            label="Name a prayer in my first reminder"
            hint="Shows the title of one of your prayers, which others may see on your locked phone."
            value={preferences.prayer_request_reminders}
            disabled={update.isPending}
            onChange={(value) => update.mutate({ prayer_request_reminders: value })}
          />
        </>
      ) : null}
      {update.error ? <Notice tone="error" message={friendlyError(update.error)} /> : null}
    </RemindersForm>
  );
}
