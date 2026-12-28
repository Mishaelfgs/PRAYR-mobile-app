import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { ChoiceChips } from '@/components/common/choice-chips';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import { CategoryPicker } from '@/components/prayers/category-picker';
import { priorities } from '@/constants/prayer-options';
import { spacing } from '@/constants/spacing';
import { usePrayerRequests } from '@/hooks/use-prayer-requests';
import { prayerRequestSchema, type PrayerRequestForm } from '@/lib/validation';
import type { PrayerRequest } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';
import { allCategories, matchCategory } from '@/utils/prayers';

type PrayerDetails = Pick<PrayerRequest, 'title' | 'description' | 'category' | 'priority' | 'scripture_reference'>;

interface PrayerFormProps {
  title: string;
  subtitle?: string;
  initial?: PrayerDetails;
  saveLabel: string;
  onSave: (details: PrayerDetails) => void;
  saving: boolean;
  error: unknown;
}

/** Shared by adding and editing. */
export function PrayerForm({ title, subtitle, initial, saveLabel, onSave, saving, error }: PrayerFormProps) {
  const { data: requests = [] } = usePrayerRequests();
  const options = allCategories(requests);
  const { control, handleSubmit } = useForm<PrayerRequestForm>({
    resolver: zodResolver(prayerRequestSchema),
    defaultValues: {
      title: initial?.title ?? '',
      description: initial?.description ?? '',
      category: initial?.category ?? 'Others',
      priority: initial?.priority ?? 'normal',
      scripture: initial?.scripture_reference ?? '',
    },
  });
  const save = handleSubmit(({ scripture, category, ...rest }) =>
    onSave({ ...rest, category: matchCategory(category, options), scripture_reference: scripture || null }),
  );

  return (
    <FormScreen
      header={<BackButton />}
      title={title}
      subtitle={subtitle}
      footer={
        <>
          {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
          <Button label={saveLabel} onPress={save} loading={saving} />
        </>
      }>
      <View style={styles.form}>
        <FormField control={control} name="title" label="Prayer" placeholder="My upcoming exams" />
        <FormField control={control} name="description" label="More about it (optional)" multiline />
        <Controller
          control={control}
          name="category"
          render={({ field, fieldState }) => (
            <CategoryPicker
              options={options}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <ChoiceChips label="Priority" options={priorities} value={field.value} onChange={field.onChange} />
          )}
        />
        <FormField
          control={control}
          name="scripture"
          label="Scripture reference (optional)"
          placeholder="Philippians 4:6-7"
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.xl } });
