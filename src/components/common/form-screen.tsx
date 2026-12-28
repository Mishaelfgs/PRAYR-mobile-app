import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/app-text';
import { spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

interface FormScreenProps extends PropsWithChildren {
  title: string;
  subtitle?: string;
  /** Sits above the title: a logo, or progress. */
  header?: ReactNode;
  /** Stays reachable at the bottom, above the keyboard. */
  footer?: ReactNode;
}

export function FormScreen({ title, subtitle, header, footer, children }: FormScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {header}
        <View style={styles.heading}>
          <AppText variant="title">{title}</AppText>
          {subtitle ? <AppText color="textMuted">{subtitle}</AppText> : null}
        </View>
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.xl },
  heading: { gap: spacing.sm },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.xs },
});
