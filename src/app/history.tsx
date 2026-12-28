import History from 'lucide-react-native/icons/history';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { Card } from '@/components/common/card';
import { EmptyState } from '@/components/common/empty-state';
import { Notice } from '@/components/common/notice';
import { Screen } from '@/components/common/screen';
import { spacing } from '@/constants/spacing';
import { usePrayerRequests } from '@/hooks/use-prayer-requests';
import { useSessionHistory } from '@/hooks/use-streak';
import type { PrayerSession } from '@/types/database';
import { formatDate, formatTimeOfDay } from '@/utils/dates';
import { friendlyError } from '@/utils/friendly-error';
import { formatTimer } from '@/utils/streak';

export default function HistoryScreen() {
  const history = useSessionHistory();
  const { data: requests = [] } = usePrayerRequests();
  const titles = new Map(requests.map(({ id, title }) => [id, title]));
  const sessions = history.data?.pages.flat() ?? [];
  return (
    <Screen header={<BackButton />} title="Prayer history" subtitle="Every prayer you've recorded.">
      {history.isPending ? <ActivityIndicator /> : null}
      {sessions.map((session) => (
        <SessionCard key={session.id} session={session} title={titles.get(session.prayer_request_id ?? '') ?? 'Prayer'} />
      ))}
      {history.error ? <Notice tone="error" message={friendlyError(history.error)} /> : null}
      {history.error || history.hasNextPage ? (
        <Button
          label={history.error ? 'Try again' : 'Show earlier prayers'}
          variant="secondary"
          loading={history.isFetching}
          onPress={() => void (sessions.length > 0 ? history.fetchNextPage() : history.refetch())}
        />
      ) : null}
      {history.data && sessions.length === 0 ? (
        <EmptyState icon={History} title="Nothing here yet." message="When you finish a prayer, it will be kept here." />
      ) : null}
    </Screen>
  );
}

function SessionCard({ session, title }: { session: PrayerSession; title: string }) {
  const { completed_at: at, duration_seconds: seconds, streak_count: streak } = session;
  return (
    <Card style={styles.card}>
      <AppText variant="label">{title}</AppText>
      <AppText variant="caption" color="textMuted">
        {`${formatDate(at)}, ${formatTimeOfDay(at)}${seconds ? ` · ${formatTimer(seconds)}` : ''}`}
      </AppText>
      {streak ? (
        <AppText variant="caption" color="gold">
          {streak === 1 ? 'Started a streak' : `Streak reached ${streak}`}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.xs, padding: spacing.lg } });
