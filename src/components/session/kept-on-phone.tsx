import { useRouter } from 'expo-router';
import CloudOff from 'lucide-react-native/icons/cloud-off';

import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { Screen } from '@/components/common/screen';

/** Shown instead of the celebration when the prayer has not reached the server. */
export function KeptOnPhone() {
  const router = useRouter();
  return (
    <Screen>
      <EmptyState
        icon={CloudOff}
        title="Kept on this phone for now."
        message="You're offline, so this prayer isn't recorded yet. PRAYR will send it when you're connected, and your streak will update then."
      />
      <Button label="Done" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
