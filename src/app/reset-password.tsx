import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/common/button';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { MessageScreen } from '@/components/common/message-screen';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { useLinkSession } from '@/hooks/use-link-session';
import { resetPasswordSchema } from '@/lib/validation';
import { updatePassword } from '@/services/auth.service';
import { friendlyError } from '@/utils/friendly-error';

/** Where password reset emails lead. */
export default function ResetPasswordScreen() {
  const router = useRouter();
  const link = useLinkSession();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmation: '' },
  });
  const update = useMutation({ mutationFn: updatePassword, onSuccess: () => router.replace('/') });
  const submit = handleSubmit(({ password }) => update.mutate(password));

  if (link.isPending) return <MessageScreen title="One moment" message="Checking your link." />;
  if (link.isError) {
    return (
      <MessageScreen title="That link didn't work" message={friendlyError(link.error)}>
        <Button label="Continue" onPress={() => router.replace('/')} />
      </MessageScreen>
    );
  }

  return (
    <FormScreen title="Choose a new password" subtitle="You'll stay logged in on this phone.">
      <View style={styles.form}>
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
          onSubmitEditing={() => void submit()}
        />
        {update.error ? <Notice tone="error" message={friendlyError(update.error)} /> : null}
        <Button label="Save password" onPress={submit} loading={update.isPending} />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
