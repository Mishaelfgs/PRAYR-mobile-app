import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { Chip } from '@/components/common/chip';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import { PhotoEditor } from '@/components/profile/photo-editor';
import { prayerTimes } from '@/constants/prayer-options';
import { spacing } from '@/constants/spacing';
import { useGoBack } from '@/hooks/use-go-back';
import { useProfile, useUpdateProfile } from '@/hooks/use-profile';
import { profileSchema } from '@/lib/validation';
import type { Profile } from '@/types/database';
import { friendlyError } from '@/utils/friendly-error';
import { toggled } from '@/utils/toggled';

export default function EditProfileScreen() {
  const { data: profile } = useProfile();
  return profile ? <EditProfile profile={profile} /> : null;
}

function EditProfile({ profile }: { profile: Profile }) {
  const goBack = useGoBack();
  const update = useUpdateProfile();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: profile.full_name, prayerTimes: profile.prayer_times },
  });
  const save = handleSubmit(({ fullName, prayerTimes: chosen }) =>
    update.mutate({ full_name: fullName, prayer_times: chosen }, { onSuccess: goBack }),
  );
  return (
    <FormScreen
      header={<BackButton />}
      title="Your profile"
      subtitle={profile.email ?? undefined}
      footer={
        <>
          {update.error ? <Notice tone="error" message={friendlyError(update.error)} /> : null}
          <Button label="Save changes" onPress={save} loading={update.isPending} />
        </>
      }>
      <PhotoEditor profile={profile} />
      <FormField control={control} name="fullName" label="Name" autoComplete="name" textContentType="name" />
      <View style={styles.group}>
        <AppText variant="label">When you like to pray</AppText>
        <Controller
          control={control}
          name="prayerTimes"
          render={({ field }) => (
            <View style={styles.chips}>
              {prayerTimes.map(({ value, label }) => (
                <Chip
                  key={value}
                  label={label}
                  selected={field.value.includes(value)}
                  onPress={() => field.onChange(toggled(field.value, value))}
                />
              ))}
            </View>
          )}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
