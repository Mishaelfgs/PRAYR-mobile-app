import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { AccountActions } from '@/components/auth/account-actions';
import { ConsentFields } from '@/components/auth/consent-fields';
import { Button } from '@/components/common/button';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import { useAcceptPolicy } from '@/hooks/use-profile';
import { consentSchema } from '@/lib/validation';
import { friendlyError } from '@/utils/friendly-error';

/** For accounts made before PRAYR asked, or with Google. Agreeing opens the app by itself. */
export default function ConsentScreen() {
  const accept = useAcceptPolicy();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(consentSchema),
    defaultValues: { isAdult: false, agrees: false },
  });
  const submit = handleSubmit(() => accept.mutate());
  return (
    <FormScreen
      title="Before you continue"
      subtitle="What you write in PRAYR is personal, so we ask first."
      footer={
        <>
          {accept.error ? <Notice tone="error" message={friendlyError(accept.error)} /> : null}
          <Button label="Continue" onPress={submit} loading={accept.isPending} />
        </>
      }>
      <ConsentFields control={control} />
      <AccountActions />
    </FormScreen>
  );
}
