import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Fraunces_500Medium } from '@expo-google-fonts/fraunces/500Medium';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/common/button';
import { MessageScreen } from '@/components/common/message-screen';
import { NotificationSync } from '@/components/reminders/notification-sync';
import { fonts } from '@/constants/typography';
import { PreferencesProvider } from '@/hooks/use-preferences';
import { useProfile } from '@/hooks/use-profile';
import { SessionProvider, useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { isSupabaseConfigured } from '@/lib/supabase';
import { signOut } from '@/services/auth.service';
import { friendlyError } from '@/utils/friendly-error';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_700Bold, Fraunces_500Medium });
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }));

  // Refreshes what is on screen when the app comes back to the front. Browsers do this already.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => subscription.remove();
  }, []);

  // If a font fails, carry on with the system font rather than a stuck splash screen.
  if (!loaded && !error) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        <SessionProvider>
          <Root />
        </SessionProvider>
      </PreferencesProvider>
    </QueryClientProvider>
  );
}

function Root() {
  const { colors, isDark } = useTheme();
  const session = useSession();
  const profile = useProfile();
  const isSettled = !isSupabaseConfigured || session === null || (session !== undefined && !profile.isPending);
  // Stays true after the first time: unmounting the navigator while a new session
  // loads would throw someone out of the password reset screen.
  const [hasStarted, setHasStarted] = useState(false);
  if (isSettled && !hasStarted) setHasStarted(true);

  useEffect(() => {
    if (hasStarted) void SplashScreen.hideAsync();
  }, [hasStarted]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  if (!hasStarted) return null;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {isSupabaseConfigured ? (
        // Someone counts as signed in once their profile is known, since it decides where they go.
        <Navigator isSignedIn={profile.data !== undefined} isOnboarded={profile.data?.onboarding_completed ?? false} />
      ) : (
        <MessageScreen
          title="Connect Supabase"
          message="Copy .env.example to .env.local, add your project URL and publishable key, then restart the dev server."
        />
      )}
      {profile.data?.onboarding_completed ? <NotificationSync /> : null}
      {session && !profile.data && profile.error ? (
        <View style={StyleSheet.absoluteFill}>
          <MessageScreen title="We couldn't open your account" message={friendlyError(profile.error)}>
            <Button label="Try again" loading={profile.isFetching} onPress={() => void profile.refetch()} />
            <Button label="Log out" variant="text" onPress={() => void signOut().catch(() => undefined)} />
          </MessageScreen>
        </View>
      ) : null}
    </>
  );
}

function Navigator({ isSignedIn, isOnboarded }: { isSignedIn: boolean; isOnboarded: boolean }) {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.medium },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
      }}>
      {/* Order matters: when a guard closes, the first screen still open is shown. */}
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={isSignedIn && !isOnboarded}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      {/* Without redirectTo, going to "/" while the tabs are locked would do nothing. */}
      <Stack.Protected guard={isSignedIn && isOnboarded} redirectTo={isSignedIn ? 'onboarding' : '(auth)'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="pray" />
        <Stack.Screen name="history" />
        <Stack.Screen name="settings/profile" />
        <Stack.Screen name="settings/reminders" />
        <Stack.Screen name="settings/password" />
        <Stack.Screen name="prayers/new" />
        <Stack.Screen name="prayers/[id]" />
        <Stack.Screen name="prayers/[id]/edit" />
        <Stack.Screen name="prayers/[id]/answered" />
        <Stack.Screen name="answered-prayers/index" />
        <Stack.Screen name="journal/new" />
        <Stack.Screen name="journal/[id]" />
        <Stack.Screen name="journal/[id]/edit" />
      </Stack.Protected>
      {/* Email links can arrive in any state. */}
      <Stack.Screen name="auth-callback" />
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}
