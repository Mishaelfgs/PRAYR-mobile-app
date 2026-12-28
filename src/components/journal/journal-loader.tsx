import { useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';

import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { Screen } from '@/components/common/screen';
import { useJournalEntry } from '@/hooks/use-journal';
import type { JournalEntry } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';

/** Loads the entry named in the route, and covers loading, failure and a missing entry. */
export function JournalLoader({ children }: { children: (entry: JournalEntry) => ReactNode }) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useJournalEntry(id);
  if (entry.data) return children(entry.data);
  return (
    <Screen header={<BackButton />}>
      {entry.isPending ? <ActivityIndicator /> : null}
      {entry.data === null ? <Notice message="We couldn't find this entry. It may have been deleted." /> : null}
      {entry.isError ? (
        <>
          <Notice tone="error" message={friendlyError(entry.error)} />
          <Button label="Try again" variant="secondary" loading={entry.isFetching} onPress={() => void entry.refetch()} />
        </>
      ) : null}
    </Screen>
  );
}
