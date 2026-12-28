import { useMutation } from '@tanstack/react-query';
import Clock from 'lucide-react-native/icons/clock';
import Flame from 'lucide-react-native/icons/flame';
import Sunrise from 'lucide-react-native/icons/sunrise';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import type { StepProps } from '@/components/onboarding/types';
import { radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';
import { friendlyError } from '@/utils/friendly-error';

const points = [
  { icon: Flame, title: 'One prayer begins it', text: 'Your first completed prayer starts a streak of 1.' },
  { icon: Clock, title: 'You have 24 hours', text: 'Come back to pray before the time runs out to keep it going. It grows about once a day, however often you pray.' },
  { icon: Sunrise, title: 'You can always begin again', text: "If a streak ends, your journey hasn't. Your prayers are still here." },
];

export function StartStep({ header, onNext }: StepProps) {
  const { colors } = useTheme();
  const finish = useMutation({ mutationFn: () => onNext({ onboarding_completed: true }) });
  return (
    <FormScreen
      header={header}
      title="Your prayer journey starts here."
      footer={
        <>
          {finish.error ? <Notice tone="error" message={friendlyError(finish.error)} /> : null}
          <Button label="Enter PRAYR" onPress={() => finish.mutate()} loading={finish.isPending} />
        </>
      }>
      {points.map(({ icon: Icon, title, text }) => (
        <View key={title} style={styles.point}>
          <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
            <Icon size={24} color={colors.accent} strokeWidth={1.7} />
          </View>
          <View style={styles.copy}>
            <AppText variant="heading">{title}</AppText>
            <AppText color="textMuted">{text}</AppText>
          </View>
        </View>
      ))}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: spacing.lg },
  icon: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: spacing.xs },
});
