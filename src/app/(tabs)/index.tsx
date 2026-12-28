import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Screen } from '@/components/common/screen';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { ScriptureCard } from '@/components/dashboard/scripture-card';
import { TodaysPrayer } from '@/components/dashboard/todays-prayer';
import { StreakCard } from '@/components/streak/streak-card';
import { spacing } from '@/constants/spacing';
import { useProfile } from '@/hooks/use-profile';
import { scriptureFor } from '@/lib/daily-scripture';
import { greetingFor } from '@/utils/greeting';

export default function HomeScreen() {
  const { data: profile } = useProfile();
  const [now, setNow] = useState(() => new Date());

  // Keeps the greeting and verse right when someone returns later in the day.
  useFocusEffect(useCallback(() => setNow(new Date()), []));

  return (
    <Screen title={greetingFor(now, profile?.full_name)} subtitle="Consistency in prayer, one moment at a time.">
      {/* Prayers can't be recorded until sessions are built, so zero is accurate. */}
      <StreakCard current={0} longest={0} totalPeriods={0} />
      <Section title="Today's Prayer">
        <TodaysPrayer />
      </Section>
      <Section title="Daily Scripture">
        <ScriptureCard scripture={scriptureFor(now)} />
      </Section>
      <QuickActions />
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md, marginTop: spacing.sm },
});
