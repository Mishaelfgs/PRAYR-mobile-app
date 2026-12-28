import { useRouter } from 'expo-router';

import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { Screen } from '@/components/common/screen';
import { ActivityCard } from '@/components/progress/activity-card';
import { MilestonesCard } from '@/components/progress/milestones-card';
import { StatGrid } from '@/components/progress/stat-grid';
import { useNow } from '@/hooks/use-now';
import { usePrayerRequests } from '@/hooks/use-prayer-requests';
import { useSessionCount, useStreak } from '@/hooks/use-streak';
import { friendlyError } from '@/utils/friendly-error';
import { streakAt } from '@/utils/streak';

export default function ProgressScreen() {
  const router = useRouter();
  const now = useNow();
  const streak = useStreak();
  const sessions = useSessionCount();
  const requests = usePrayerRequests();
  const error = streak.error ?? sessions.error ?? requests.error;
  const having = (status: string) => requests.data?.filter((request) => request.status === status).length;
  const stats = [
    { label: 'Current streak', value: streak.data && streakAt(streak.data, now).current },
    { label: 'Longest streak', value: streak.data?.longest },
    { label: 'Prayer sessions', value: sessions.data },
    { label: 'Completed periods', value: streak.data?.total_periods },
    { label: 'Active prayers', value: having('active') },
    { label: 'Answered prayers', value: having('answered') },
  ];
  return (
    <Screen title="Progress" subtitle="Your rhythm, at your own pace.">
      {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
      <StatGrid stats={stats} />
      <ActivityCard />
      {streak.data ? <MilestonesCard longest={streak.data.longest} /> : null}
      <Button label="Prayer history" variant="secondary" onPress={() => router.navigate('/history')} />
      <Button label="Answered prayers" variant="secondary" onPress={() => router.navigate('/answered-prayers')} />
    </Screen>
  );
}
