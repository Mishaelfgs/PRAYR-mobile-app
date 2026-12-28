import { useRouter } from 'expo-router';
import Sparkles from 'lucide-react-native/icons/sparkles';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { ConfirmDelete } from '@/components/common/confirm-delete';
import { EmptyState } from '@/components/common/empty-state';
import { Notice } from '@/components/common/notice';
import { Screen } from '@/components/common/screen';
import { spacing } from '@/constants/spacing';
import { useDeleteTestimony, usePrayerRequests, useTestimonies } from '@/hooks/use-prayer-requests';
import { useTheme } from '@/hooks/use-theme';
import type { AnsweredPrayer, PrayerRequest } from '@/types/database';
import { formatDate, formatMonth } from '@/utils/dates';
import { friendlyError } from '@/utils/friendly-error';
import { answeredTimeline } from '@/utils/prayers';

export default function AnsweredPrayersScreen() {
  const testimonies = useTestimonies();
  const requests = usePrayerRequests();
  const error = testimonies.error ?? requests.error;
  const timeline = testimonies.data && requests.data ? answeredTimeline(testimonies.data, requests.data) : null;
  return (
    <Screen header={<BackButton />} title="Answered prayers" subtitle="A record of gratitude to return to.">
      {error ? (
        <>
          <Notice tone="error" message={friendlyError(error)} />
          <Button
            label="Try again"
            variant="secondary"
            loading={testimonies.isFetching || requests.isFetching}
            onPress={() => void Promise.all([testimonies.refetch(), requests.refetch()])}
          />
        </>
      ) : null}
      {!timeline && !error ? <ActivityIndicator /> : null}
      {timeline?.map(({ testimony, request }, index) => {
        const month = formatMonth(new Date(testimony.answered_at));
        const previous = timeline[index - 1];
        const isNewMonth = !previous || formatMonth(new Date(previous.testimony.answered_at)) !== month;
        return (
          <View key={testimony.id} style={styles.group}>
            {isNewMonth ? <AppText variant="heading">{month}</AppText> : null}
            <TimelineItem testimony={testimony} request={request} />
          </View>
        );
      })}
      {timeline?.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No answered prayers yet."
          message="When a prayer is answered, its story will be kept here for you to return to."
        />
      ) : null}
    </Screen>
  );
}

function TimelineItem({ testimony, request }: { testimony: AnsweredPrayer; request: PrayerRequest | undefined }) {
  const { colors } = useTheme();
  const router = useRouter();
  const remove = useDeleteTestimony();
  return (
    <View style={[styles.item, { borderColor: colors.gold }]}>
      <AppText variant="caption" color="gold">
        {formatDate(testimony.answered_at)}
      </AppText>
      <AppText variant="heading">{testimony.title || request?.title || 'An answered prayer'}</AppText>
      {testimony.testimony ? <AppText color="textMuted">{testimony.testimony}</AppText> : null}
      {request ? (
        <Button
          label="Open prayer"
          variant="text"
          onPress={() => router.navigate({ pathname: '/prayers/[id]', params: { id: request.id } })}
        />
      ) : (
        // Its prayer is gone, so this is the only place it can be removed.
        <ConfirmDelete
          thing="testimony"
          loading={remove.isPending}
          error={remove.error}
          onDelete={() => remove.mutate(testimony.id)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  item: { borderLeftWidth: 2, paddingLeft: spacing.lg, gap: spacing.sm },
});
