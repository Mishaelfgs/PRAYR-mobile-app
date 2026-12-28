import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/app-text';
import { spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

interface ScreenProps extends PropsWithChildren {
  title?: string;
  subtitle?: string;
  /** Sits above the title, such as a back button. */
  header?: ReactNode;
  /** Set when a native header already clears the status bar. */
  hasHeader?: boolean;
}

export function Screen({ title, subtitle, header, hasHeader = false, children }: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: hasHeader ? spacing.lg : insets.top + spacing.xl },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      {header}
      {title ? (
        <View style={styles.header}>
          <AppText variant="title">{title}</AppText>
          {subtitle ? <AppText color="textMuted">{subtitle}</AppText> : null}
        </View>
      ) : null}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: spacing.xxxl, gap: spacing.lg },
  header: { gap: spacing.xs, marginBottom: spacing.sm },
});
