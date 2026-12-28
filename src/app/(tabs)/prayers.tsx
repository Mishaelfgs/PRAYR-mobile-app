import { useRouter } from 'expo-router';
import HandHeart from 'lucide-react-native/icons/hand-heart';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { Notice } from '@/components/common/notice';
import { Screen } from '@/components/common/screen';
import { SegmentedControl } from '@/components/common/segmented-control';
import { TextField } from '@/components/common/text-field';
import { PrayerRequestCard } from '@/components/prayers/prayer-request-card';
import { statuses } from '@/constants/prayer-options';
import { usePrayerRequests } from '@/hooks/use-prayer-requests';
import type { PrayerStatus } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';
import { filterRequests } from '@/utils/prayers';

const empty: Record<PrayerStatus, { title: string; message: string }> = {
  active: { title: 'Nothing here yet.', message: "What's on your heart? Your prayer requests will be kept here." },
  answered: { title: 'No answered prayers yet.', message: 'When a prayer is answered, you can mark it and write how.' },
  archived: { title: 'Nothing archived.', message: 'Prayers you set aside will rest here.' },
};

export default function PrayersScreen() {
  const router = useRouter();
  const requests = usePrayerRequests();
  const [status, setStatus] = useState<PrayerStatus>('active');
  const [search, setSearch] = useState('');
  const shown = filterRequests(requests.data ?? [], status, search);
  const isSearching = search.trim() !== '';

  return (
    <Screen title="My Prayers" subtitle="The people and moments you're holding.">
      <Button label="Add a prayer" onPress={() => router.navigate('/prayers/new')} />
      <SegmentedControl label="Show" options={statuses} value={status} onChange={setStatus} />
      {requests.data?.length ? (
        <TextField label="Search" placeholder="Title, details or category" value={search} onChangeText={setSearch} autoCorrect={false} />
      ) : null}
      {requests.isPending ? <ActivityIndicator /> : null}
      {requests.error ? (
        <>
          <Notice tone="error" message={friendlyError(requests.error)} />
          <Button label="Try again" variant="secondary" loading={requests.isFetching} onPress={() => void requests.refetch()} />
        </>
      ) : null}
      {shown.map((request) => (
        <PrayerRequestCard key={request.id} request={request} />
      ))}
      {requests.data && shown.length === 0 ? (
        <EmptyState
          icon={HandHeart}
          title={isSearching ? 'No matches here.' : empty[status].title}
          message={isSearching ? 'Try another word, or look under a different tab.' : empty[status].message}
        />
      ) : null}
    </Screen>
  );
}
