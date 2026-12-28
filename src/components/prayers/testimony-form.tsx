import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { ChoiceChips } from '@/components/common/choice-chips';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { useGoBack } from '@/hooks/use-go-back';
import { useMarkAnswered } from '@/hooks/use-prayer-requests';
import { testimonySchema, type TestimonyForm as TestimonyValues } from '@/lib/validation';
import type { AnsweredPrayer, PrayerRequest } from '@/types/database';
import { daysAgo, fromDay, toDay } from '@/utils/dates';
import { friendlyError } from '@/utils/friendly-error';

type When = 'today' | 'yesterday' | 'other';

const whenOptions: { value: When; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'other', label: 'Another day' },
];

interface TestimonyFormProps {
  request: PrayerRequest;
  existing: AnsweredPrayer | null;
}

export function TestimonyForm({ request, existing }: TestimonyFormProps) {
  const goBack = useGoBack();
  const save = useMarkAnswered(request.id);
  const [when, setWhen] = useState<When>(existing ? 'other' : 'today');
  const { control, handleSubmit } = useForm<TestimonyValues>({
    resolver: zodResolver(testimonySchema),
    defaultValues: {
      title: existing?.title ?? request.title,
      testimony: existing?.testimony ?? '',
      answeredOn: toDay(existing ? new Date(existing.answered_at) : new Date()),
    },
  });
  const submit = handleSubmit(({ title, testimony, answeredOn }) =>
    save.mutate({ title, testimony, answered_at: fromDay(answeredOn)!.toISOString() }, { onSuccess: goBack }),
  );

  return (
    <FormScreen
      header={<BackButton />}
      title={request.status === 'answered' ? 'Your testimony' : 'A prayer answered'}
      subtitle="Would you like to record how this prayer was answered? You can leave it blank."
      footer={
        <>
          {save.error ? <Notice tone="error" message={friendlyError(save.error)} /> : null}
          <Button
            label={request.status === 'answered' ? 'Save testimony' : 'Mark as answered'}
            onPress={submit}
            loading={save.isPending}
          />
        </>
      }>
      <View style={styles.form}>
        <FormField control={control} name="title" label="Title (optional)" />
        <FormField control={control} name="testimony" label="What happened? (optional)" multiline />
        <Controller
          control={control}
          name="answeredOn"
          render={({ field }) => (
            <ChoiceChips
              label="When was it answered?"
              options={whenOptions}
              value={when}
              onChange={(next) => {
                setWhen(next);
                if (next !== 'other') field.onChange(toDay(daysAgo(next === 'today' ? 0 : 1)));
              }}
            />
          )}
        />
        {when === 'other' ? (
          <FormField
            control={control}
            name="answeredOn"
            label="Date (year-month-day)"
            placeholder="2026-01-31"
            keyboardType="numbers-and-punctuation"
          />
        ) : null}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.xl } });
