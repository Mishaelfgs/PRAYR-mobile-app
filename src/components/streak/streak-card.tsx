import Flame from 'lucide-react-native/icons/flame';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { palette } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

export interface StreakSummary {
  current: number;
  longest: number;
  totalPeriods: number;
}

export function StreakCard({ current, longest, totalPeriods }: StreakSummary) {
  const { colors } = useTheme();
  const active = current > 0;
  return (
    <View style={[styles.card, { backgroundColor: colors.hero }]}>
      <View style={styles.top}>
        <View style={styles.count}>
          <AppText variant="numeral" color="onHero">
            {current}
          </AppText>
          <AppText variant="label" color="onHeroMuted">
            {current === 1 ? 'day' : 'days'}
          </AppText>
        </View>
        <View style={[styles.arch, { backgroundColor: active ? palette.gold : 'rgba(169, 155, 232, 0.16)' }]}>
          <Flame size={38} strokeWidth={1.6} color={active ? palette.midnight : palette.lavender} />
        </View>
      </View>
      <AppText color="onHero">
        {active ? "You're building a beautiful habit." : 'Every journey begins with one prayer.'}
      </AppText>
      <View style={styles.stats}>
        <Stat label="Longest streak" value={longest} />
        <Stat label="Completed periods" value={totalPeriods} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <AppText variant="heading" color="onHero">
        {value}
      </AppText>
      <AppText variant="caption" color="onHeroMuted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.xl, gap: spacing.lg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { flexShrink: 1 },
  arch: {
    width: 84,
    height: 104,
    borderTopLeftRadius: 42,
    borderTopRightRadius: 42,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(181, 176, 204, 0.18)',
    paddingTop: spacing.lg,
  },
  stat: { flex: 1 },
});
