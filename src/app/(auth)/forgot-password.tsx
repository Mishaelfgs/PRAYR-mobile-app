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
import { forgotPasswordSchema } from '@/lib/validation';
import { requestPasswordReset } from '@/services/auth.service';
import { friendlyError } from '@/utils/friendly-error';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const reset = useMutation({ mutationFn: requestPasswordReset });
  const submit = handleSubmit(({ email }) => reset.mutate(email));
  const backToLogin = () => router.dismissTo('/login');

  if (reset.isSuccess) {
    return (
      <MessageScreen
        title="Check your email"
        message={`If there is an account for ${reset.variables}, a reset link is on its way. Open it on this phone.`}>
        <Button label="Back to log in" onPress={backToLogin} />
      </MessageScreen>
    );
  }

  return (
    <FormScreen title="Reset your password" subtitle="We'll email you a link to choose a new one.">
      <View style={styles.form}>
        <FormField
          control={control}
          name="email"
          label="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          onSubmitEditing={() => void submit()}
        />
        {reset.error ? <Notice tone="error" message={friendlyError(reset.error)} /> : null}
        <Button label="Send reset link" onPress={submit} loading={reset.isPending} />
        <Button label="Back to log in" variant="text" onPress={backToLogin} />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
