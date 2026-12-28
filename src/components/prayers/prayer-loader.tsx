import { useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';

import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { Screen } from '@/components/common/screen';
import { usePrayerRequest } from '@/hooks/use-prayer-requests';
import type { PrayerRequest } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';

/** Loads the request named in the route, and covers loading, failure and a missing request. */
export function PrayerLoader({ children }: { children: (request: PrayerRequest) => ReactNode }) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = usePrayerRequest(id);
  if (request.data) return children(request.data);
  return (
    <Screen header={<BackButton />}>
      {request.isPending ? <ActivityIndicator /> : null}
      {request.data === null ? <Notice message="We couldn't find this prayer. It may have been deleted." /> : null}
      {request.isError ? (
        <>
          <Notice tone="error" message={friendlyError(request.error)} />
          <Button label="Try again" variant="secondary" loading={request.isFetching} onPress={() => void request.refetch()} />
        </>
      ) : null}
    </Screen>
  );
}
