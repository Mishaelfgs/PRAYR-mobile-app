import { useMutation } from '@tanstack/react-query';
import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { Chip } from '@/components/common/chip';
import { FormScreen } from '@/components/common/form-screen';
import { MessageScreen } from '@/components/common/message-screen';
import { Notice } from '@/components/common/notice';
import { SegmentedControl } from '@/components/common/segmented-control';
import { SwitchRow } from '@/components/common/switch-row';
import { TimezonePicker } from '@/components/onboarding/timezone-picker';
import { formatTime, MAX_REMINDERS, reminderHours, suggestedReminders } from '@/constants/prayer-options';
import { spacing } from '@/constants/spacing';
import { useNotificationPreferences, useRequestNotificationPermission, useSaveReminders } from '@/hooks/use-reminders';
import type { NotificationPreferences, Profile, ReminderFrequency } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';
import { toggled } from '@/utils/toggled';

const frequencies: { value: ReminderFrequency; label: string }[] = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekends', label: 'Weekends' },
];

const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

interface RemindersFormProps {
  profile: Profile;
  header: ReactNode;
  title: string;
  subtitle: string;
  saveLabel: string;
  onSaved: (timezone: string) => Promise<void> | void;
  /** Extra choices shown while reminders are on. */
  children?: ReactNode;
}

/** Shared by onboarding and settings. */
export function RemindersForm(props: RemindersFormProps) {
  const saved = useNotificationPreferences();
  if (saved.isPending) return null;
  if (saved.error) {
    return (
      <MessageScreen title="We couldn't load your reminders" message={friendlyError(saved.error)}>
        <Button label="Try again" onPress={() => void saved.refetch()} loading={saved.isFetching} />
      </MessageScreen>
    );
  }
  return <LoadedForm {...props} saved={saved.data} />;
}

function LoadedForm({
  profile,
  header,
  title,
  subtitle,
  saveLabel,
  onSaved,
  saved,
  children,
}: RemindersFormProps & { saved: NotificationPreferences }) {
  // Before the first save, start from what they told us on the previous step.
  const isFirstVisit = profile.onboarding_step <= 2 && saved.reminder_times.length === 0;
  const [enabled, setEnabled] = useState(isFirstVisit || saved.enabled);
  const [times, setTimes] = useState(
    isFirstVisit ? suggestedReminders(profile.prayer_times) : saved.reminder_times.map((time) => time.slice(0, 5)),
  );
  const [frequency, setFrequency] = useState(saved.frequency);
  const [timezone, setTimezone] = useState(isFirstVisit ? deviceTimezone() : saved.timezone);

  const reminders = useSaveReminders();
  const permission = useRequestNotificationPermission();
  const next = useMutation({
    mutationFn: async () => {
      // Asked here, in answer to a choice. A no is respected, and the choices are still saved.
      if (enabled) await permission.mutateAsync().catch(() => undefined);
      await reminders.mutateAsync({ enabled, times: [...times].sort(), frequency, timezone });
      await onSaved(timezone);
    },
  });

  return (
    <FormScreen
      header={header}
      title={title}
      subtitle={subtitle}
      footer={
        <>
          {next.error ? <Notice tone="error" message={friendlyError(next.error)} /> : null}
          <Button
            label={saveLabel}
            onPress={() => next.mutate()}
            loading={next.isPending}
            disabled={enabled && times.length === 0}
          />
        </>
      }>
      <SwitchRow label="Remind me to pray" value={enabled} onChange={setEnabled} />
      {enabled ? (
        <>
          <Group label={`Times (up to ${MAX_REMINDERS})`}>
            <View style={styles.times}>
              {reminderHours.map((time) => (
                <Chip
                  key={time}
                  label={formatTime(time)}
                  selected={times.includes(time)}
                  onPress={() => {
                    if (times.includes(time) || times.length < MAX_REMINDERS) setTimes(toggled(times, time));
                  }}
                />
              ))}
            </View>
          </Group>
          <Group label="How often">
            <SegmentedControl label="How often" options={frequencies} value={frequency} onChange={setFrequency} />
          </Group>
          {children}
        </>
      ) : null}
      <Group label="Your timezone">
        <TimezonePicker value={timezone} onChange={setTimezone} />
        <AppText variant="caption" color="textMuted">
          Reminders follow your phone&apos;s clock, so they stay right when you travel.
        </AppText>
      </Group>
    </FormScreen>
  );
}

function Group({ label, children }: PropsWithChildren<{ label: string }>) {
  return (
    <View style={styles.group}>
      <AppText variant="label">{label}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
