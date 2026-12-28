import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import type { z } from 'zod';

import { GoogleButton } from '@/components/auth/google-button';
import { ArchMark } from '@/components/common/arch-mark';
import { Button } from '@/components/common/button';
import { FormField } from '@/components/common/form-field';
import { FormScreen } from '@/components/common/form-screen';
import { Notice } from '@/components/common/notice';
import { spacing } from '@/constants/spacing';
import { loginSchema } from '@/lib/validation';
import { signIn } from '@/services/auth.service';
import { friendlyError } from '@/utils/friendly-error';

export default function LoginScreen() {
  const router = useRouter();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const login = useMutation({
    mutationFn: ({ email, password }: z.infer<typeof loginSchema>) => signIn(email, password),
  });
  const submit = handleSubmit((values) => login.mutate(values));

  return (
    <FormScreen
      header={<ArchMark size={72} />}
      title="Welcome to PRAYR"
      subtitle="Log in to continue your prayer journey.">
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
        />
        <FormField
          control={control}
          name="password"
          label="Password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={() => void submit()}
        />
        {login.error ? <Notice tone="error" message={friendlyError(login.error)} /> : null}
        <Button label="Log in" onPress={submit} loading={login.isPending} />
        <GoogleButton />
        <Button label="Forgot your password?" variant="text" onPress={() => router.push('/forgot-password')} />
        <Button label="New here? Create an account" variant="text" onPress={() => router.push('/signup')} />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
