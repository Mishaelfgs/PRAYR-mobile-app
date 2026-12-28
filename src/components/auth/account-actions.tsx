import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { Card } from '@/components/common/card';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { useSession } from '@/hooks/use-session';
import { deleteAccount, signOut } from '@/services/auth.service';
import { friendlyError } from '@/utils/friendly-error';

export function AccountActions() {
  const userId = useSession()?.user.id;
  const [confirming, setConfirming] = useState(false);
  const leave = useMutation({ mutationFn: signOut });
  const remove = useMutation({ mutationFn: () => deleteAccount(userId!) });
  const error = leave.error ?? remove.error;

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Account</AppText>
      {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
      {confirming ? (
        <>
          <AppText color="textMuted">
            This permanently deletes your account, prayers, journal, photo and history. It cannot be undone.
          </AppText>
          <Button label="Delete everything" variant="danger" loading={remove.isPending} onPress={() => remove.mutate()} />
          <Button label="Keep my account" variant="secondary" disabled={remove.isPending} onPress={() => setConfirming(false)} />
        </>
      ) : (
        <>
          <Button label="Log out" variant="secondary" loading={leave.isPending} onPress={() => leave.mutate()} />
          <Button label="Delete account" variant="danger" disabled={leave.isPending} onPress={() => setConfirming(true)} />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.md } });
