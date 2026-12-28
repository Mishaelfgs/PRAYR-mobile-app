import Flame from 'lucide-react-native/icons/flame';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { palette } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { useNow } from '@/hooks/use-now';
import { useStreak } from '@/hooks/use-streak';
import { useTheme } from '@/hooks/use-theme';
import { formatTimeOfDay } from '@/utils/dates';
import { friendlyError } from '@/utils/friendly-error';
import { formatCountdown, streakAt } from '@/utils/streak';

export function StreakCard() {
  const { colors } = useTheme();
  const { data: streak, error, refetch } = useStreak();
  const now = useNow();
  const state = streak ? streakAt(streak, now) : null;
  const active = state?.isActive ?? false;

  // The countdown only shows time passing. The server has the last word on when it ends.
  const justEnded = streak?.is_active === true && !active;
  useEffect(() => {
    if (justEnded) void refetch();
  }, [justEnded, refetch]);

  return (
    <View style={[styles.card, { backgroundColor: colors.hero }]}>
      <View style={styles.top}>
        <View style={styles.count}>
          <AppText variant="numeral" color="onHero">
            {state?.current ?? '–'}
          </AppText>
          <AppText variant="label" color="onHeroMuted">
            {state?.current === 1 ? 'day' : 'days'}
          </AppText>
        </View>
        <View style={[styles.arch, { backgroundColor: active ? palette.gold : 'rgba(169, 155, 232, 0.16)' }]}>
          <Flame size={38} strokeWidth={1.6} color={active ? palette.midnight : palette.lavender} />
        </View>
      </View>
      {error && !streak ? <AppText color="onHero">{friendlyError(error)}</AppText> : null}
      {state && streak ? (
        <View style={styles.message}>
          <AppText color="onHero">
            {active
              ? "You're building a beautiful habit."
              : state.hasEnded
                ? "Your streak has ended, but your journey hasn't."
                : 'Every journey begins with one prayer.'}
          </AppText>
          {active ? (
            <>
              <AppText variant="caption" color="onHeroMuted" style={styles.expires}>
                Your streak expires in
              </AppText>
              <AppText variant="title" color="onHero" style={styles.countdown}>
                {formatCountdown(state.remaining)}
              </AppText>
              <AppText variant="caption" color="onHeroMuted">
                {state.canGrow
                  ? 'Pray before then to keep it growing.'
                  : `You've prayed. Pray again from ${formatTimeOfDay(streak.next_counts_at!)} to keep it growing.`}
              </AppText>
            </>
          ) : null}
        </View>
      ) : null}
      <View style={styles.stats}>
        <Stat label="Longest streak" value={streak?.longest ?? '–'} />
        <Stat label="Completed periods" value={streak?.total_periods ?? '–'} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="heading" color="onHero">
        {value}
      </AppText>
      <AppText variant="caption" color="onHeroMuted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.xl, gap: spacing.lg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { flexShrink: 1 },
  arch: {
    width: 84,
    height: 104,
    borderTopLeftRadius: 42,
    borderTopRightRadius: 42,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { gap: spacing.xs },
  expires: { marginTop: spacing.sm },
  countdown: { fontVariant: ['tabular-nums'] },
  stats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(181, 176, 204, 0.18)',
    paddingTop: spacing.lg,
  },
  stat: { flex: 1 },
});
