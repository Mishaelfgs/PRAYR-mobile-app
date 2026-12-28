import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Card } from '@/components/common/card';
import { spacing } from '@/constants/spacing';

export function StatGrid({ stats }: { stats: readonly { label: string; value: number | undefined }[] }) {
  return (
    <View style={styles.grid}>
      {stats.map((stat) => (
        <Card key={stat.label} style={styles.tile}>
          <AppText variant="title">{stat.value ?? '–'}</AppText>
          <AppText variant="caption" color="textMuted">
            {stat.label}
          </AppText>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { flexGrow: 1, flexBasis: '45%', padding: spacing.lg },
});
