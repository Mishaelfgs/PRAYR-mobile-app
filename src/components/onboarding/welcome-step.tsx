import { useMutation } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/app-text';
import { ArchMark } from '@/components/common/arch-mark';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import type { StepProps } from '@/components/onboarding/types';
import { spacing } from '@/constants/spacing';
import { friendlyError } from '@/utils/friendly-error';

export function WelcomeStep({ onNext }: StepProps) {
  const insets = useSafeAreaInsets();
  const next = useMutation({ mutationFn: () => onNext() });
  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }]}>
      <View style={styles.mark}>
        <ArchMark size={208} />
      </View>
      <View style={styles.copy}>
        <AppText variant="hero">Make room for prayer.</AppText>
        <AppText color="textMuted">
          Build consistency, remember what matters, and make time for conversations with God.
        </AppText>
      </View>
      {next.error ? <Notice tone="error" message={friendlyError(next.error)} /> : null}
      <Button label="Get Started" onPress={() => next.mutate()} loading={next.isPending} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.xl, gap: spacing.xl },
  mark: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  copy: { gap: spacing.md },
});
