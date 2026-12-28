import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Card } from '@/components/common/card';
import { PressableScale } from '@/components/common/pressable-scale';
import { spacing } from '@/constants/spacing';
import type { JournalEntry } from '@/types/database';
import { formatDay } from '@/utils/dates';

export function JournalCard({ entry }: { entry: JournalEntry }) {
  const router = useRouter();
  return (
    <PressableScale
      accessibilityLabel={entry.title}
      accessibilityHint="Opens this entry"
      onPress={() => router.navigate({ pathname: '/journal/[id]', params: { id: entry.id } })}>
      <Card style={styles.card}>
        <AppText variant="caption" color="accent">
          {[formatDay(entry.entry_date), entry.mood].filter(Boolean).join(' · ')}
        </AppText>
        <AppText variant="heading">{entry.title}</AppText>
        {entry.content ? (
          <AppText color="textMuted" numberOfLines={3}>
            {entry.content}
          </AppText>
        ) : null}
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.sm } });
