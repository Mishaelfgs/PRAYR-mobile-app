import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Avatar } from '@/components/common/avatar';
import { Button } from '@/components/common/button';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { useChangePhoto, useRemovePhoto } from '@/hooks/use-profile';
import type { Profile } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';

/** Saves as soon as a photo is chosen, apart from the form below it. */
export function PhotoEditor({ profile }: { profile: Profile }) {
  const change = useChangePhoto();
  const remove = useRemovePhoto();
  const error = change.error ?? remove.error;
  return (
    <View style={styles.group}>
      <View style={styles.row}>
        <Avatar profile={profile} />
        <View style={styles.buttons}>
          <Button
            label={profile.avatar_url ? 'Change photo' : 'Add a photo'}
            variant="secondary"
            loading={change.isPending}
            disabled={remove.isPending}
            onPress={() => {
              remove.reset();
              change.mutate();
            }}
          />
          {profile.avatar_url ? (
            <Button
              label="Remove photo"
              variant="text"
              loading={remove.isPending}
              disabled={change.isPending}
              onPress={() => {
                change.reset();
                remove.mutate();
              }}
            />
          ) : null}
        </View>
      </View>
      <AppText variant="caption" color="textMuted">
        Your photo is private to your account.
      </AppText>
      {error ? <Notice tone="error" message={friendlyError(error)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  buttons: { flex: 1, gap: spacing.xs },
});
