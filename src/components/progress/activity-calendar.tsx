import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';
import type { ActivityDay } from '@/types/database';
import { activityWeeks } from '@/utils/activity';
import { fromDay } from '@/utils/dates';

const WEEKS = 16;
const shades = [0, 0.4, 0.7, 1];
const shadeFor = (count: number) => shades[Math.min(count, shades.length - 1)];

/** One square per day, a column per week, darker with more prayers. */
export function ActivityCalendar({ activity }: { activity: readonly ActivityDay[] }) {
  const weeks = activityWeeks(activity, WEEKS);
  const month = new Intl.DateTimeFormat(undefined, { month: 'short' });
  const monthOf = (week: number) => month.format(fromDay(weeks[week][0].day)!);
  const daysPrayed = weeks.flat().filter(({ count }) => count > 0).length;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`You prayed on ${daysPrayed} ${daysPrayed === 1 ? 'day' : 'days'} in the last ${WEEKS} weeks.`}
      style={styles.calendar}>
      <View style={styles.weeks}>
        {weeks.map((days, index) => (
          <View key={days[0].day} style={styles.week}>
            <View style={styles.month}>
              {/* The first label is dropped when it would run into the next. */}
              {(index === 0 ? monthOf(0) === monthOf(2) : monthOf(index) !== monthOf(index - 1)) && index < WEEKS - 1 ? (
                <View style={styles.monthText}>
                  <AppText variant="caption" color="textMuted">
                    {monthOf(index)}
                  </AppText>
                </View>
              ) : null}
            </View>
            {days.map(({ day, count, isFuture }) => (
              <Square key={day} shade={shadeFor(count)} hidden={isFuture} />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <AppText variant="caption" color="textMuted">
          Prayers a day: 0
        </AppText>
        {shades.map((shade) => (
          <View key={shade} style={styles.key}>
            <Square shade={shade} />
          </View>
        ))}
        <AppText variant="caption" color="textMuted">
          3+
        </AppText>
      </View>
    </View>
  );
}

function Square({ shade, hidden }: { shade: number; hidden?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.square, { backgroundColor: colors.surfaceMuted }, hidden && styles.hidden]}>
      <View style={[styles.fill, { backgroundColor: colors.accent, opacity: shade }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: { gap: spacing.md },
  weeks: { flexDirection: 'row', gap: 3 },
  week: { flex: 1, gap: 3 },
  month: { height: 20 },
  // Wider than its column, so the name is not cut off.
  monthText: { position: 'absolute', width: 48 },
  square: { aspectRatio: 1, borderRadius: 3, overflow: 'hidden' },
  fill: { flex: 1 },
  hidden: { opacity: 0 },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs },
  key: { width: 14 },
});
