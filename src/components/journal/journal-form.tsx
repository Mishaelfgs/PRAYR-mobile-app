import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { ChoiceChips } from '@/components/common/choice-chips';
import { DayField } from '@/components/common/day-field';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import { moods } from '@/constants/prayer-options';
import { spacing } from '@/constants/spacing';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePrayerRequests } from '@/hooks/use-prayer-requests';
import { journalSchema, type JournalForm as JournalValues } from '@/lib/validation';
import type { JournalDetails } from '@/types/database';
import { toDay } from '@/utils/dates';
import { friendlyError } from '@/utils/friendly-error';

const moodOptions = [{ value: '', label: 'None' }, ...moods.map((mood) => ({ value: mood as string, label: mood as string }))];

interface JournalFormProps {
  title: string;
  initial: Partial<JournalDetails>;
  onSave: (details: JournalDetails) => Promise<unknown>;
  saving: boolean;
  error: unknown;
}

/** Shared by writing and editing. */
export function JournalForm({ title, initial, onSave, saving, error }: JournalFormProps) {
  const { data: requests = [] } = usePrayerRequests();
  const { control, handleSubmit, formState } = useForm<JournalValues>({
    resolver: zodResolver(journalSchema),
    defaultValues: {
      title: initial.title ?? '',
      content: initial.content ?? '',
      day: initial.entry_date ?? toDay(new Date()),
      mood: initial.mood ?? '',
      requestId: initial.prayer_request_id ?? '',
    },
  });
  const guard = useLeaveGuard(formState.isDirty);
  const linkable = requests.filter(({ id, status }) => status !== 'archived' || id === initial.prayer_request_id);
  const save = handleSubmit(({ day, mood, requestId, ...text }) =>
    // A failure is shown through `error`, and the words stay on screen.
    onSave({ ...text, entry_date: day, mood: mood || null, prayer_request_id: requestId || null }).then(guard.finish, () => undefined),
  );

  return (
    <FormScreen
      header={<BackButton />}
      title={title}
      subtitle="Only you can see your journal in PRAYR."
      footer={
        guard.isAsking ? (
          <>
            <Notice message="Leave without saving what you wrote?" />
            <Button label="Keep writing" onPress={guard.stay} />
            <Button label="Leave without saving" variant="danger" onPress={guard.leave} />
          </>
        ) : (
          <>
            {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
            <Button label="Save entry" onPress={save} loading={saving} />
          </>
        )
      }>
      <View style={styles.form}>
        <FormField control={control} name="title" label="Title" placeholder="What I'm grateful for" />
        <FormField control={control} name="content" label="Your thoughts" multiline style={styles.content} />
        <DayField control={control} name="day" label="Day" />
        <Controller
          control={control}
          name="mood"
          render={({ field }) => (
            <ChoiceChips label="Mood (optional)" options={moodOptions} value={field.value} onChange={field.onChange} />
          )}
        />
        {linkable.length > 0 ? (
          <Controller
            control={control}
            name="requestId"
            render={({ field }) => (
              <ChoiceChips
                label="About a prayer (optional)"
                options={[{ value: '', label: 'None' }, ...linkable.map((request) => ({ value: request.id, label: request.title }))]}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        ) : null}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.xl }, content: { minHeight: 220 } });
