import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { Pressable, StyleSheet, View } from 'react-native';

import { minTouch, radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

interface StepProgressProps {
  step: number;
  total: number;
  onBack: () => void;
}

export function StepProgress({ step, total, onBack }: StepProgressProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.back}>
        <ChevronLeft size={24} color={colors.text} strokeWidth={1.8} />
      </Pressable>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`Step ${step + 1} of ${total}`}
        style={styles.bars}>
        {Array.from({ length: total }, (_, index) => (
          <View key={index} style={[styles.bar, { backgroundColor: index <= step ? colors.accent : colors.border }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  back: { width: minTouch, height: minTouch, marginLeft: -spacing.md, alignItems: 'center', justifyContent: 'center' },
  bars: { flex: 1, flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 4, borderRadius: radius.pill },
});
