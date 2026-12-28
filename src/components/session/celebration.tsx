import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import Flame from 'lucide-react-native/icons/flame';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { palette } from '@/constants/colors';
import { spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';
import type { StreakReading } from '@/services/session.service';
import { formatTimeOfDay } from '@/utils/dates';

interface CelebrationProps {
  counted: boolean;
  streak: StreakReading;
}

/** Shown only once the server has confirmed the prayer is recorded. */
export function Celebration({ counted, streak }: CelebrationProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const flame = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  useEffect(() => {
    if (!counted) return;
    if (!reduceMotion) scale.set(withDelay(150, withSequence(withSpring(1.18), withSpring(1))));
    // Not every device can vibrate, and that is no reason to interrupt this moment.
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  }, [counted, reduceMotion, scale]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.hero, paddingBottom: insets.bottom + spacing.xl }]}>
      <View style={styles.body}>
        <Animated.View style={[styles.arch, flame]}>
          <Flame size={64} strokeWidth={1.5} color={palette.midnight} />
        </Animated.View>
        <AppText variant="numeral" color="onHero">
          {streak.current}
        </AppText>
        <AppText variant="label" color="onHeroMuted">
          day streak
        </AppText>
        <AppText variant="title" color="onHero" center>
          {counted && streak.total_periods === 1 ? 'Your journey has begun.' : 'Your prayer is complete.'}
        </AppText>
        <AppText color="onHeroMuted" center>
          {counted
            ? "You're building consistency."
            : `It's saved in your history. To grow your streak, pray again between ${formatTimeOfDay(streak.next_counts_at!)} and ${formatTimeOfDay(streak.expires_at!)}.`}
        </AppText>
      </View>
      <Button label="Done" variant="gold" onPress={() => router.dismissTo('/')} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.xl },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  arch: {
    width: 132,
    height: 164,
    borderTopLeftRadius: 66,
    borderTopRightRadius: 66,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    marginBottom: spacing.lg,
    backgroundColor: palette.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
