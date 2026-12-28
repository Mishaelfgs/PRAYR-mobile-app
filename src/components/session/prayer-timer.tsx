import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { Button } from '@/components/common/button';
import { spacing } from '@/constants/spacing';
import type { PrayerTimerState } from '@/hooks/use-prayer-timer';
import { formatTimer } from '@/utils/streak';

export function PrayerTimer({ timer }: { timer: PrayerTimerState }) {
  if (!timer.used) return <Button label="Use a timer (optional)" variant="text" onPress={timer.start} />;
  return (
    <View style={styles.timer}>
      <AppText variant="title" style={styles.digits}>
        {formatTimer(timer.seconds)}
      </AppText>
      <Button
        label={timer.isRunning ? 'Pause timer' : 'Resume timer'}
        variant="text"
        onPress={timer.isRunning ? timer.pause : timer.start}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  timer: { alignItems: 'center', gap: spacing.xs },
  digits: { fontVariant: ['tabular-nums'] },
});
