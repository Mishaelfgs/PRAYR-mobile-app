import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { useGoBack } from '@/hooks/use-go-back';
import { useDeletePrayerRequest, useUpdatePrayerRequest } from '@/hooks/use-prayer-requests';
import type { PrayerRequest } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';

export function PrayerActions({ request }: { request: PrayerRequest }) {
  const { id, status } = request;
  const router = useRouter();
  const goBack = useGoBack();
  const [confirming, setConfirming] = useState(false);
  const update = useUpdatePrayerRequest(id);
  const remove = useDeletePrayerRequest(id);
  const error = update.error ?? remove.error;
  const params = { id };

  if (confirming) {
    return (
      <View style={styles.actions}>
        {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
        <AppText color="textMuted">
          This permanently deletes the prayer and cannot be undone.
          {status === 'answered' ? ' Any testimony you wrote stays saved in your account.' : ''}
        </AppText>
        <Button
          label="Delete this prayer"
          variant="danger"
          loading={remove.isPending}
          onPress={() => remove.mutate(undefined, { onSuccess: goBack })}
        />
        <Button label="Keep it" variant="secondary" disabled={remove.isPending} onPress={() => setConfirming(false)} />
      </View>
    );
  }

  return (
    <View style={styles.actions}>
      {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
      {status === 'active' ? (
        <>
          <Button
            label="Start Praying"
            onPress={() => router.navigate({ pathname: '/pray', params: { requestId: id } })}
          />
          <Button
            label="Mark as answered"
            variant="secondary"
            onPress={() => router.navigate({ pathname: '/prayers/[id]/answered', params })}
          />
        </>
      ) : (
        <Button
          label="Make active again"
          variant={status === 'answered' ? 'secondary' : 'primary'}
          loading={update.isPending}
          onPress={() => update.mutate({ status: 'active' })}
        />
      )}
      {status === 'answered' ? (
        <Button
          label="Edit testimony"
          variant="secondary"
          onPress={() => router.navigate({ pathname: '/prayers/[id]/answered', params })}
        />
      ) : null}
      <Button
        label="Write in my journal"
        variant="secondary"
        onPress={() => router.navigate({ pathname: '/journal/new', params: { requestId: id } })}
      />
      <Button label="Edit prayer" variant="secondary" onPress={() => router.navigate({ pathname: '/prayers/[id]/edit', params })} />
      {status === 'active' ? (
        <Button
          label="Archive"
          variant="secondary"
          loading={update.isPending}
          onPress={() => update.mutate({ status: 'archived' })}
        />
      ) : null}
      <Button label="Delete" variant="danger" disabled={update.isPending} onPress={() => setConfirming(true)} />
    </View>
  );
}

const styles = StyleSheet.create({ actions: { gap: spacing.md, marginTop: spacing.sm } });
