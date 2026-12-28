import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AccountActions } from '@/components/auth/account-actions';
import { PolicyLink } from '@/components/auth/policy-link';
import { AppText } from '@/components/common/app-text';
import { Avatar } from '@/components/common/avatar';
import { Button } from '@/components/common/button';
import { Card } from '@/components/common/card';
import { Screen } from '@/components/common/screen';
import { SegmentedControl } from '@/components/common/segmented-control';
import { spacing } from '@/constants/spacing';
import { usePreferences } from '@/hooks/use-preferences';
import { useProfile } from '@/hooks/use-profile';
import type { ThemePreference } from '@/lib/storage';

const themes: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { preferences, updatePreferences } = usePreferences();
  const { data: profile } = useProfile();
  return (
    <Screen
      header={profile ? <Avatar profile={profile} /> : null}
      title={profile?.full_name || 'Profile'}
      subtitle={profile?.email ?? undefined}>
      <Card style={styles.card}>
        <AppText variant="heading">Settings</AppText>
        <Button label="Edit profile" variant="secondary" onPress={() => router.navigate('/settings/profile')} />
        <Button label="Reminders" variant="secondary" onPress={() => router.navigate('/settings/reminders')} />
        <Button label="Change password" variant="secondary" onPress={() => router.navigate('/settings/password')} />
      </Card>
      <Card style={styles.card}>
        <AppText variant="heading">Appearance</AppText>
        <SegmentedControl
          label="Theme"
          options={themes}
          value={preferences.theme}
          onChange={(theme) => updatePreferences({ theme })}
        />
      </Card>
      <Card style={styles.card}>
        <AppText variant="heading">Privacy</AppText>
        <AppText color="textMuted">
          Your prayers, journal and photo are stored in PRAYR&apos;s database, and access rules let only your account read them. They
          travel over an encrypted connection. They are not end-to-end encrypted, so whoever operates the
          database could technically reach them. We never share them or send them to AI services.
        </AppText>
        <PolicyLink />
      </Card>
      <AccountActions />
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.md } });
