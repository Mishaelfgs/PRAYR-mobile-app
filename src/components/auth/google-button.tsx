import { useMutation } from '@tanstack/react-query';

import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { isGoogleSignInEnabled } from '@/lib/supabase';
import { signInWithGoogle } from '@/services/auth.service';
import { friendlyError } from '@/utils/friendly-error';

/** Hidden until Google is configured, so nobody meets a button that cannot work. */
export function GoogleButton() {
  const google = useMutation({ mutationFn: signInWithGoogle });
  if (!isGoogleSignInEnabled) return null;
  return (
    <>
      <Button label="Continue with Google" variant="secondary" loading={google.isPending} onPress={() => google.mutate()} />
      {google.error ? <Notice tone="error" message={friendlyError(google.error)} /> : null}
    </>
  );
}
