import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/app-text';
import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { ScriptureCard } from '@/components/dashboard/scripture-card';
import { Celebration } from '@/components/session/celebration';
import { KeptOnPhone } from '@/components/session/kept-on-phone';
import { PrayerTimer } from '@/components/session/prayer-timer';
import { spacing } from '@/constants/spacing';
import { useRecordPrayer } from '@/hooks/use-streak';
import { useTheme } from '@/hooks/use-theme';
import { usePrayerTimer } from '@/hooks/use-prayer-timer';
import { scriptureFor } from '@/lib/daily-scripture';
import type { PrayerRequest } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';

export function PrayerSession({ request }: { request: PrayerRequest | null }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // One id for this whole visit, so trying again after a failure cannot record it twice.
  const [eventId] = useState(randomUUID);
  const [scripture] = useState(() => scriptureFor(new Date()));
  const [asking, setAsking] = useState(false);
  const timer = usePrayerTimer();
  const record = useRecordPrayer();

  if (record.data === 'pending') return <KeptOnPhone />;
  if (record.data) return <Celebration {...record.data} />;

  const ask = () => {
    timer.pause();
    setAsking(true);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
        showsVerticalScrollIndicator={false}>
        <BackButton />
        <View style={styles.request}>
          <AppText variant="hero" center>
            {request?.title ?? 'Be still, and pray.'}
          </AppText>
          {request?.description ? (
            <AppText color="textMuted" center>
              {request.description}
            </AppText>
          ) : null}
          {request?.scripture_reference ? (
            <AppText variant="scripture" color="accent" center>
              {request.scripture_reference}
            </AppText>
          ) : null}
        </View>
        {request?.scripture_reference ? null : <ScriptureCard scripture={scripture} />}
        {asking ? null : <PrayerTimer timer={timer} />}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        {asking ? (
          <>
            {record.error ? (
              <Notice tone="error" message={`This prayer isn't recorded yet. ${friendlyError(record.error)}`} />
            ) : null}
            <AppText variant="heading" center style={styles.question}>
              Have you finished praying?
            </AppText>
            <Button
              label="Yes, I Have Prayed"
              loading={record.isPending}
              onPress={() => record.mutate({ eventId, requestId: request?.id ?? null, seconds: timer.seconds || null })}
            />
            <Button
              label="Continue Praying"
              variant="secondary"
              disabled={record.isPending}
              onPress={() => {
                setAsking(false);
                timer.resume();
              }}
            />
          </>
        ) : (
          <Button label="I'm finished" onPress={ask} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.xl },
  request: { flexGrow: 1, justifyContent: 'center', gap: spacing.lg, paddingVertical: spacing.xl },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.md },
  question: { marginBottom: spacing.xs },
});
