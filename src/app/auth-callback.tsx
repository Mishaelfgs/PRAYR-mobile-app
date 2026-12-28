import { Redirect, useRouter } from 'expo-router';

import { Button } from '@/components/common/button';
import { MessageScreen } from '@/components/common/message-screen';
import { useLinkSession } from '@/hooks/use-link-session';
import { useProfile } from '@/hooks/use-profile';
import { friendlyError, isOpenedElsewhere } from '@/utils/friendly-error';

/** Where confirmation emails and Google sign-in return to. */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const link = useLinkSession();
  const profile = useProfile();
  if (link.isSuccess && !profile.isPending) return <Redirect href="/" />;
  if (!link.isError) return <MessageScreen title="One moment" message="Signing you in." />;
  // Supabase confirms the email before the link gets here, so only the automatic login failed.
  if (isOpenedElsewhere(link.error)) {
    return (
      <MessageScreen title="Almost there" message="Your email should be confirmed now. Log in to continue.">
        <Button label="Continue" onPress={() => router.replace('/')} />
      </MessageScreen>
    );
  }
  return (
    <MessageScreen title="That link didn't work" message={friendlyError(link.error)}>
      <Button label="Continue" onPress={() => router.replace('/')} />
    </MessageScreen>
  );
}
