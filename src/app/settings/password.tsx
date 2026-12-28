import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/back-button';
import { Button } from '@/components/common/button';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { useGoBack } from '@/hooks/use-go-back';
import { useProfile } from '@/hooks/use-profile';
import { changePasswordSchema } from '@/lib/validation';
import { changePassword } from '@/services/auth.service';
import { friendlyError } from '@/utils/friendly-error';

export default function ChangePasswordScreen() {
  const goBack = useGoBack();
  const { data: profile } = useProfile();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: '', password: '', confirmation: '' },
  });
  const change = useMutation({
    mutationFn: (values: { current: string; password: string }) =>
      changePassword(profile?.email ?? '', values.current, values.password),
    onSuccess: goBack,
  });
  const wrongPassword = (change.error as { code?: string } | null)?.code === 'invalid_credentials';
  return (
    <FormScreen
      header={<BackButton />}
      title="Change password"
      subtitle="Forgot your current one? Log out and choose “Forgot your password?”."
      footer={
        <>
          {change.error ? (
            <Notice
              tone="error"
              message={wrongPassword ? "Your current password isn't right. Please try again." : friendlyError(change.error)}
            />
          ) : null}
          <Button
            label="Save password"
            loading={change.isPending}
            onPress={handleSubmit((values) => change.mutate(values))}
          />
        </>
      }>
      <View style={styles.form}>
        <FormField
          control={control}
          name="current"
          label="Current password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
        />
        <FormField
          control={control}
          name="password"
          label="New password"
          placeholder="At least 8 characters"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <FormField
          control={control}
          name="confirmation"
          label="Repeat new password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
