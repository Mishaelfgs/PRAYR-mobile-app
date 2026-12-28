import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import type { ThemeColors } from '@/constants/colors';
import { statuses } from '@/constants/prayer-options';
import { radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';
import type { PrayerRequest } from '@/types/database';

/** Category, status, and priority when it is not the usual one. */
export function PrayerTags({ request }: { request: PrayerRequest }) {
  const { category, priority, status } = request;
  return (
    <View style={styles.row}>
      <Tag label={category} color="accent" background="accentSoft" />
      <Tag label={statuses.find(({ value }) => value === status)!.label} color="sage" background="sageSoft" />
      {priority !== 'normal' ? (
        <Tag label={priority === 'high' ? 'High priority' : 'Low priority'} color="gold" background="goldSoft" />
      ) : null}
    </View>
  );
}

function Tag({ label, color, background }: { label: string; color: keyof ThemeColors; background: keyof ThemeColors }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.tag, { backgroundColor: colors[background] }]}>
      <AppText variant="caption" color={color}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  tag: { borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
});
