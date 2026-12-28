import BookOpen from 'lucide-react-native/icons/book-open';

import { EmptyState } from '@/components/common/empty-state';
import { Screen } from '@/components/common/screen';

export default function JournalScreen() {
  return (
    <Screen title="Journal" subtitle="A private place to reflect.">
      <EmptyState
        icon={BookOpen}
        title="Your first page is waiting."
        message="Reflections, gratitude and lessons learned will be kept here."
      />
    </Screen>
  );
}
