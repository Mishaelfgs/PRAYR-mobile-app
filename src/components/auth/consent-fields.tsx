import { type Control, Controller, useFormState } from 'react-hook-form';
import { View } from 'react-native';

import { PolicyLink } from '@/components/auth/policy-link';
import { AppText } from '@/components/common/app-text';
import { CheckRow } from '@/components/common/check-row';
import type { ConsentForm } from '@/lib/validation';

/** Two separate questions, never ticked in advance, so agreeing is always a choice. */
export function ConsentFields({ control }: { control: Control<ConsentForm> }) {
  const { errors } = useFormState({ control });
  const error = errors.isAdult ?? errors.agrees;
  return (
    <View>
      <Controller
        control={control}
        name="isAdult"
        render={({ field }) => <CheckRow label="I'm 18 or over." checked={field.value} onChange={field.onChange} />}
      />
      <Controller
        control={control}
        name="agrees"
        render={({ field }) => (
          <CheckRow
            label="I agree that PRAYR can store what I write, which may show my religious beliefs, as the privacy policy explains."
            checked={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {error ? (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error.message}
        </AppText>
      ) : null}
      <PolicyLink />
    </View>
  );
}
