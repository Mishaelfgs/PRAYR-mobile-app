import { useMutation } from '@tanstack/react-query';
import { useState, type PropsWithChildren } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { Chip } from '@/components/common/chip';
import { FormScreen } from '@/components/common/form-screen';
import { MessageScreen } from '@/components/common/message-screen';
import { Notice } from '@/components/common/notice';
import { SegmentedControl } from '@/components/common/segmented-control';
import { TimezonePicker } from '@/components/onboarding/timezone-picker';
import type { StepProps } from '@/components/onboarding/types';
import { formatTime, reminderHours, suggestedReminders } from '@/constants/prayer-options';
import { spacing } from '@/constants/spacing';
import { useNotificationPreferences, useSaveReminders } from '@/hooks/use-reminders';
import { useTheme } from '@/hooks/use-theme';
import type { NotificationPreferences, ReminderFrequency } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';
import { toggled } from '@/utils/toggled';

const frequencies: { value: ReminderFrequency; label: string }[] = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekends', label: 'Weekends' },
];

const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

export function RemindersStep(props: StepProps) {
  const saved = useNotificationPreferences();
  if (saved.isPending) return null;
  if (saved.error) {
    return (
      <MessageScreen title="We couldn't load your reminders" message={friendlyError(saved.error)}>
        <Button label="Try again" onPress={() => void saved.refetch()} loading={saved.isFetching} />
      </MessageScreen>
    );
  }
  return <RemindersForm {...props} saved={saved.data} />;
}

function RemindersForm({ profile, header, onNext, saved }: StepProps & { saved: NotificationPreferences }) {
  const { colors } = useTheme();
  // Before the first save, start from what they told us on the previous step.
  const isFirstVisit = profile.onboarding_step <= 2 && saved.reminder_times.length === 0;
  const [enabled, setEnabled] = useState(isFirstVisit || saved.enabled);
  const [times, setTimes] = useState(
    isFirstVisit ? suggestedReminders(profile.prayer_times) : saved.reminder_times.map((time) => time.slice(0, 5)),
  );
  const [frequency, setFrequency] = useState(saved.frequency);
  const [timezone, setTimezone] = useState(isFirstVisit ? deviceTimezone() : saved.timezone);

  const reminders = useSaveReminders();
  const next = useMutation({
    mutationFn: async () => {
      await reminders.mutateAsync({ enabled, times: [...times].sort(), frequency, timezone });
      await onNext({ timezone });
    },
  });

  return (
    <FormScreen
      header={header}
      title="A gentle nudge"
      subtitle="Choose when you'd like to be reminded to pray."
      footer={
        <>
          {next.error ? <Notice tone="error" message={friendlyError(next.error)} /> : null}
          <Button
            label="Continue"
            onPress={() => next.mutate()}
            loading={next.isPending}
            disabled={enabled && times.length === 0}
          />
        </>
      }>
      <View style={styles.toggle}>
        <AppText style={styles.grow}>Remind me to pray</AppText>
        <Switch
          accessibilityLabel="Remind me to pray"
          value={enabled}
          onValueChange={setEnabled}
          trackColor={{ true: colors.accent, false: colors.border }}
          thumbColor={colors.surface}
        />
      </View>
      {enabled ? (
        <>
          <Group label="Times">
            <View style={styles.times}>
              {reminderHours.map((time) => (
                <Chip
                  key={time}
                  label={formatTime(time)}
                  selected={times.includes(time)}
                  onPress={() => setTimes(toggled(times, time))}
                />
              ))}
            </View>
          </Group>
          <Group label="How often">
            <SegmentedControl label="How often" options={frequencies} value={frequency} onChange={setFrequency} />
          </Group>
        </>
      ) : null}
      <Group label="Your timezone">
        <TimezonePicker value={timezone} onChange={setTimezone} />
      </Group>
      {enabled ? (
        <Notice message="Reminders aren't sent in this version yet. We'll keep your choices ready for when they are." />
      ) : null}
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
  toggle: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  group: { gap: spacing.md },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
