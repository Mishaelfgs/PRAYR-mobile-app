import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/app-text';
import { ArchMark } from '@/components/common/arch-mark';
import { spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

interface MessageScreenProps extends PropsWithChildren {
  title: string;
  message: string;
}

/** A full-screen message with optional buttons, for states with nothing else to show. */
export function MessageScreen({ title, message, children }: MessageScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
      ]}>
      <View style={styles.body}>
        <ArchMark size={96} />
        <AppText variant="title" center>
          {title}
        </AppText>
        <AppText color="textMuted" center>
          {message}
        </AppText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.xl, gap: spacing.sm },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
});
