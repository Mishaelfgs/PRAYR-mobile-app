import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { policyVersion } from '@/constants/policy';
import { supabase } from '@/lib/supabase';
import { deletePhotoFile } from '@/services/profile.service';

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/**
 * Only for someone who has agreed to the policy, which is recorded with the account.
 * Resolves to true when the person must confirm their email before signing in.
 */
export async function signUp(fullName: string, email: string, password: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, policy_version: policyVersion }, emailRedirectTo: Linking.createURL('auth-callback') },
  });
  if (error) throw error;
  return data.session === null;
}

export async function resendConfirmation(email: string) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: Linking.createURL('auth-callback') },
  });
  if (error) throw error;
}

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: Linking.createURL('reset-password'),
  });
  if (error) throw error;
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

/** Checks the current password first, so an unlocked phone is not enough to take over an account. */
export async function changePassword(email: string, current: string, next: string) {
  await signIn(email, current);
  await updatePassword(next);
}

const exchanges = new Map<string, Promise<void>>();

/**
 * Trades the one-time code in an email or Google link for a session. Android can
 * deliver the same link twice, so repeat calls share one exchange.
 */
export function exchangeCode(code: string): Promise<void> {
  let exchange = exchanges.get(code);
  if (!exchange) {
    exchange = supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) throw error;
    });
    exchanges.set(code, exchange);
  }
  return exchange;
}

/** Resolves without signing in if the person closes the Google window. */
export async function signInWithGoogle() {
  const redirectTo = Linking.createURL('auth-callback');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return;
  const code = new URL(result.url).searchParams.get('code');
  if (!code) throw new Error('Google sign-in returned no code');
  await exchangeCode(code);
}

export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

/** The photo goes first: deleting the account removes everything else, but not stored files. */
export async function deleteAccount(userId: string) {
  await deletePhotoFile(userId);
  const { error } = await supabase.rpc('delete_account');
  if (error) throw error;
  await signOut();
}
