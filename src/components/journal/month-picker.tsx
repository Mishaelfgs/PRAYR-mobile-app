import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { SegmentedControl } from '@/components/common/segmented-control';
import { minTouch } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';
import { formatMonth, monthStart } from '@/utils/dates';

const modes: { value: 'all' | 'month'; label: string }[] = [
  { value: 'all', label: 'All entries' },
  { value: 'month', label: 'By month' },
];

/** `month` is any moment within the chosen month, or null for every entry. */
export function MonthPicker({ month, onChange }: { month: Date | null; onChange: (month: Date | null) => void }) {
  const { colors } = useTheme();
  const thisMonth = monthStart(new Date());
  const isLatest = month !== null && month >= thisMonth;
  return (
    <>
      <SegmentedControl
        label="Show"
        options={modes}
        value={month ? 'month' : 'all'}
        onChange={(mode) => onChange(mode === 'all' ? null : thisMonth)}
      />
      {month ? (
        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => onChange(monthStart(month, -1))}
            style={styles.arrow}>
            <ChevronLeft size={22} color={colors.accent} />
          </Pressable>
          <AppText variant="label" accessibilityLiveRegion="polite">
            {formatMonth(month)}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            accessibilityState={{ disabled: isLatest }}
            disabled={isLatest}
            onPress={() => onChange(monthStart(month, 1))}
            style={[styles.arrow, isLatest && styles.disabled]}>
            <ChevronRight size={22} color={colors.accent} />
          </Pressable>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.3 },
});
