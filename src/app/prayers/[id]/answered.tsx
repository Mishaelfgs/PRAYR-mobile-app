import { ActivityIndicator } from 'react-native';

import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { Screen } from '@/components/common/screen';
import { PrayerLoader } from '@/components/prayers/prayer-loader';
import { TestimonyForm } from '@/components/prayers/testimony-form';
import { useTestimony } from '@/hooks/use-prayer-requests';
import type { PrayerRequest } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';

export default function AnsweredPrayerScreen() {
  return <PrayerLoader>{(request) => <Testimony request={request} />}</PrayerLoader>;
}

/** Waits for anything already written, so saving cannot replace it with a blank form. */
function Testimony({ request }: { request: PrayerRequest }) {
  const existing = useTestimony(request.id);
  if (existing.data !== undefined) return <TestimonyForm request={request} existing={existing.data} />;
  return (
    <Screen header={<BackButton />}>
      {existing.error ? (
        <>
          <Notice tone="error" message={friendlyError(existing.error)} />
          <Button label="Try again" variant="secondary" loading={existing.isFetching} onPress={() => void existing.refetch()} />
        </>
      ) : (
        <ActivityIndicator />
      )}
    </Screen>
  );
}
