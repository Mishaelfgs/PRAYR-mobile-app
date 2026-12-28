import Sparkles from 'lucide-react-native/icons/sparkles';

import { EmptyState } from '@/components/common/empty-state';
import { Screen } from '@/components/common/screen';

export default function AnsweredPrayersScreen() {
  return (
    <Screen hasHeader>
      <EmptyState
        icon={Sparkles}
        title="A record of gratitude."
        message="When a prayer is answered, its story will be kept here for you to return to."
      />
    </Screen>
  );
}
