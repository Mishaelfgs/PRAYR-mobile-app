import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Card } from '@/components/common/card';
import { PressableScale } from '@/components/common/pressable-scale';
import { PrayerTags } from '@/components/prayers/prayer-tags';
import { spacing } from '@/constants/spacing';
import type { PrayerRequest } from '@/types/database';
import { formatDate } from '@/utils/dates';

export function PrayerRequestCard({ request }: { request: PrayerRequest }) {
  const router = useRouter();
  const lastPrayed = request.last_prayed_at ? ` · Last prayed ${formatDate(request.last_prayed_at)}` : '';
  return (
    <PressableScale
      accessibilityLabel={request.title}
      accessibilityHint="Opens this prayer"
      onPress={() => router.navigate({ pathname: '/prayers/[id]', params: { id: request.id } })}>
      <Card style={styles.card}>
        <AppText variant="heading">{request.title}</AppText>
        {request.description ? (
          <AppText color="textMuted" numberOfLines={3}>
            {request.description}
          </AppText>
        ) : null}
        <PrayerTags request={request} />
        <AppText variant="caption" color="textMuted">
          {`Added ${formatDate(request.created_at)}${lastPrayed}`}
        </AppText>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.sm } });
