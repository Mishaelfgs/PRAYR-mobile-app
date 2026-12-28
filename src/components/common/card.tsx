import { StyleSheet, View, type ViewProps } from 'react-native';

import { radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

export function Card({ style, ...rest }: ViewProps) {
  const { colors, isDark } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        !isDark && styles.shadow,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.xl },
  shadow: { boxShadow: '0 6px 20px rgba(23, 21, 43, 0.05)' },
});
