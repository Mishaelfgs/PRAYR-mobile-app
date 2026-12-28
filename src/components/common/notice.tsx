import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

interface NoticeProps {
  message: string;
  tone?: 'info' | 'error';
}

export function Notice({ message, tone = 'info' }: NoticeProps) {
  const { colors } = useTheme();
  const isError = tone === 'error';
  return (
    <View
      accessibilityRole={isError ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[styles.notice, { backgroundColor: isError ? colors.surface : colors.accentSoft, borderColor: isError ? colors.danger : 'transparent' }]}>
      <AppText variant="label" color={isError ? 'danger' : 'text'}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({ notice: { borderRadius: radius.md, borderWidth: 1, padding: spacing.lg } });
