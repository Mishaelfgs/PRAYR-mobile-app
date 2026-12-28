import { useLocalSearchParams } from 'expo-router';

import { PrayerSession } from '@/components/session/prayer-session';
import { usePrayerRequest } from '@/hooks/use-prayer-requests';

export default function PrayScreen() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  const { data: request, isPending } = usePrayerRequest(requestId ?? '');
  if (requestId && isPending) return null;
  // Prayer never waits on a request: one that is missing or failed to load is simply left out.
  return <PrayerSession request={request ?? null} />;
}
