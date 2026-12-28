import { useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Card } from '@/components/common/card';
import { Notice } from '@/components/common/notice';
import { SegmentedControl } from '@/components/common/segmented-control';
import { ActivityCalendar } from '@/components/progress/activity-calendar';
import { spacing } from '@/constants/spacing';
import { useActivity } from '@/hooks/use-streak';
import { summarise } from '@/utils/activity';
import { friendlyError } from '@/utils/friendly-error';

const ranges = [
  { value: 'week', label: '7 days', days: 7 },
  { value: 'month', label: '30 days', days: 30 },
  { value: 'all', label: 'All time', days: null },
] as const;

const plural = (count: number, word: string) => `${count} ${count === 1 ? word : `${word}s`}`;

export function ActivityCard() {
  const activity = useActivity();
  const [range, setRange] = useState<(typeof ranges)[number]['value']>('week');
  const totals = activity.data && summarise(activity.data, ranges.find(({ value }) => value === range)!.days);
  return (
    <Card style={styles.card}>
      <AppText variant="heading">Your activity</AppText>
      <SegmentedControl label="Period" options={ranges} value={range} onChange={setRange} />
      {activity.isPending ? <ActivityIndicator /> : null}
      {activity.error ? <Notice tone="error" message={friendlyError(activity.error)} /> : null}
      {totals ? (
        <AppText accessibilityLiveRegion="polite">
          {totals.prayers === 0
            ? 'Your next prayer will appear here.'
            : `${plural(totals.prayers, 'prayer')} on ${plural(totals.days, 'day')}.`}
        </AppText>
      ) : null}
      {activity.data ? <ActivityCalendar activity={activity.data} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.lg } });
