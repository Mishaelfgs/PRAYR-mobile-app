import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { BackButton } from '@/components/common/back-button';
import { Screen } from '@/components/common/screen';
import { PrayerActions } from '@/components/prayers/prayer-actions';
import { PrayerLoader } from '@/components/prayers/prayer-loader';
import { PrayerTags } from '@/components/prayers/prayer-tags';
import { TestimonyCard } from '@/components/prayers/testimony-card';
import { spacing } from '@/constants/spacing';
import { formatDate } from '@/utils/dates';

export default function PrayerDetailsScreen() {
  return (
    <PrayerLoader>
      {(request) => (
        <Screen header={<BackButton />} title={request.title}>
          <PrayerTags request={request} />
          {request.description ? <AppText>{request.description}</AppText> : null}
          <View style={styles.facts}>
            {request.scripture_reference ? <Fact label="Scripture" value={request.scripture_reference} /> : null}
            <Fact label="Added" value={formatDate(request.created_at)} />
            {request.last_prayed_at ? <Fact label="Last prayed" value={formatDate(request.last_prayed_at)} /> : null}
          </View>
          {request.status === 'answered' ? <TestimonyCard requestId={request.id} /> : null}
          <PrayerActions request={request} />
        </Screen>
      )}
    </PrayerLoader>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <AppText color="textMuted">{label}</AppText>
      <AppText style={styles.value}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { gap: spacing.sm },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  value: { flexShrink: 1, textAlign: 'right' },
});
