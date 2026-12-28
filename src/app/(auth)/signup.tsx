import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { type Control, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import type { z } from 'zod';

import { ConsentFields } from '@/components/auth/consent-fields';
import { GoogleButton } from '@/components/auth/google-button';
import { Button } from '@/components/common/button';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { MessageScreen } from '@/components/common/message-screen';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { type ConsentForm, signupSchema } from '@/lib/validation';
import { resendConfirmation, signUp } from '@/services/auth.service';
import { friendlyError } from '@/utils/friendly-error';

export default function SignupScreen() {
  const router = useRouter();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: '', email: '', password: '', isAdult: false, agrees: false },
  });
  const signup = useMutation({
    mutationFn: ({ fullName, email, password }: z.infer<typeof signupSchema>) => signUp(fullName, email, password),
  });
  const submit = handleSubmit((values) => signup.mutate(values));

  // When no confirmation is needed, the new session opens onboarding by itself.
  if (signup.data === true) return <CheckEmail email={signup.variables.email} />;

  return (
    <FormScreen title="Create your account" subtitle="Your prayers and reflections stay private to you.">
      <View style={styles.form}>
        <FormField
          control={control}
          name="fullName"
          label="Name"
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
        />
        <FormField
          control={control}
          name="email"
          label="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
        />
        <FormField
          control={control}
          name="password"
          label="Password"
          placeholder="At least 8 characters"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={() => void submit()}
        />
        <ConsentFields control={control as unknown as Control<ConsentForm>} />
        {signup.error ? <Notice tone="error" message={friendlyError(signup.error)} /> : null}
        <Button label="Create account" onPress={submit} loading={signup.isPending} />
        <GoogleButton />
        <Button label="Already have an account? Log in" variant="text" onPress={() => router.dismissTo('/login')} />
      </View>
    </FormScreen>
  );
}

function CheckEmail({ email }: { email: string }) {
  const router = useRouter();
  const resend = useMutation({ mutationFn: () => resendConfirmation(email) });
  return (
    <MessageScreen
      title="Check your email"
      message={`If ${email} is new to PRAYR, a confirmation link is on its way. Open it on this phone.`}>
      {resend.isSuccess ? <Notice message="We've sent another link." /> : null}
      {resend.error ? <Notice tone="error" message={friendlyError(resend.error)} /> : null}
      <Button label="Back to log in" onPress={() => router.dismissTo('/login')} />
      <Button label="Send it again" variant="text" loading={resend.isPending} onPress={() => resend.mutate()} />
    </MessageScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
