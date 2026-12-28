import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Card } from '@/components/common/card';
import { milestones } from '@/constants/prayer-options';
import { minTouch, radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

/** Once reached, a milestone stays reached, whatever the current streak. */
export function MilestonesCard({ longest }: { longest: number }) {
  const { colors } = useTheme();
  const next = milestones.find((days) => days > longest);
  return (
    <Card style={styles.card}>
      <AppText variant="heading">Milestones</AppText>
      <AppText color="textMuted">
        {next ? `Next: a streak of ${next}. There's no rush.` : "You've reached every milestone. What a journey."}
      </AppText>
      <View style={styles.row}>
        {milestones.map((days) => {
          const reached = days <= longest;
          return (
            <View
              key={days}
              accessible
              accessibilityLabel={`Streak of ${days}, ${reached ? 'reached' : 'not reached yet'}`}
              style={[styles.badge, { backgroundColor: reached ? colors.goldSoft : 'transparent', borderColor: reached ? colors.gold : colors.border }]}>
              <AppText variant="label" color={reached ? 'gold' : 'textMuted'}>
                {days}
              </AppText>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badge: {
    width: minTouch,
    height: minTouch,
    borderWidth: 1,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
