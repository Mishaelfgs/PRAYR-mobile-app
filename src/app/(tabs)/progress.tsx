import CalendarHeart from 'lucide-react-native/icons/calendar-heart';

import { EmptyState } from '@/components/common/empty-state';
import { Screen } from '@/components/common/screen';
import { StatGrid } from '@/components/progress/stat-grid';

// Prayers can't be recorded until sessions are built, so these are true zeros.
const stats = ['Current streak', 'Longest streak', 'Prayer sessions', 'Answered prayers'].map((label) => ({
  label,
  value: 0,
}));

export default function ProgressScreen() {
  return (
    <Screen title="Progress" subtitle="Your rhythm, at your own pace.">
      <StatGrid stats={stats} />
      <EmptyState
        icon={CalendarHeart}
        title="Your rhythm will show here."
        message="Each day you pray will add a little colour to your calendar."
      />
    </Screen>
  );
}
