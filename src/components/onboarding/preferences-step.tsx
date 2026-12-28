import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/common/button';
import { Chip } from '@/components/common/chip';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import type { StepProps } from '@/components/onboarding/types';
import { prayerTimes } from '@/constants/prayer-options';
import { spacing } from '@/constants/spacing';
import { friendlyError } from '@/utils/friendly-error';
import { toggled } from '@/utils/toggled';

export function PreferencesStep({ profile, header, onNext }: StepProps) {
  const [chosen, setChosen] = useState(profile.prayer_times);
  const next = useMutation({ mutationFn: () => onNext({ prayer_times: chosen }) });
  return (
    <FormScreen
      header={header}
      title="When do you usually prefer to pray?"
      subtitle="Choose as many as you like."
      footer={
        <>
          {next.error ? <Notice tone="error" message={friendlyError(next.error)} /> : null}
          <Button
            label="Continue"
            onPress={() => next.mutate()}
            loading={next.isPending}
            disabled={chosen.length === 0}
          />
        </>
      }>
      <View style={styles.options}>
        {prayerTimes.map(({ value, label }) => (
          <Chip
            key={value}
            label={label}
            selected={chosen.includes(value)}
            onPress={() => setChosen(toggled(chosen, value))}
          />
        ))}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ options: { gap: spacing.md } });
