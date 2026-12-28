import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/common/button';
import { ChoiceChips } from '@/components/common/choice-chips';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import type { StepProps } from '@/components/onboarding/types';
import { categories } from '@/constants/prayer-options';
import { spacing } from '@/constants/spacing';
import { useCreatePrayerRequest } from '@/hooks/use-prayer-requests';
import { prayerRequestSchema, type PrayerRequestForm } from '@/lib/validation';
import { friendlyError } from '@/utils/friendly-error';

const categoryOptions = categories.map((name) => ({ value: name as string, label: name }));

export function FirstPrayerStep({ header, onNext }: StepProps) {
  // Fixed for this visit, so pressing the button again after a failure cannot save twice.
  const [id] = useState(randomUUID);
  const createRequest = useCreatePrayerRequest();
  const { control, handleSubmit } = useForm<PrayerRequestForm>({
    resolver: zodResolver(prayerRequestSchema),
    defaultValues: { title: '', description: '', category: 'Others', priority: 'normal', scripture: '' },
  });
  const save = useMutation({
    mutationFn: async (values: PrayerRequestForm) => {
      await createRequest.mutateAsync({
        id,
        title: values.title,
        description: values.description,
        category: values.category,
      });
      await onNext();
    },
  });
  const skip = useMutation({ mutationFn: () => onNext() });
  const error = save.error ?? skip.error;

  return (
    <FormScreen
      header={header}
      title="What's on your heart?"
      subtitle="Write down one thing you'd like to pray about. It's private to your account."
      footer={
        <>
          {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
          <Button
            label="Save my prayer"
            onPress={handleSubmit((values) => save.mutate(values))}
            loading={save.isPending}
            disabled={skip.isPending}
          />
          <Button label="Not right now" variant="text" onPress={() => skip.mutate()} disabled={save.isPending} />
        </>
      }>
      <View style={styles.form}>
        <FormField control={control} name="title" label="Prayer" placeholder="My upcoming exams" />
        <FormField control={control} name="description" label="More about it (optional)" multiline />
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <ChoiceChips label="Category" options={categoryOptions} value={field.value} onChange={field.onChange} />
          )}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
