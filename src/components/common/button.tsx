import { ActivityIndicator, StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { PressableScale } from '@/components/common/pressable-scale';
import { palette, type ThemeColors } from '@/constants/colors';
import { minTouch, radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger' | 'gold';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
}

const labelColors: Record<ButtonVariant, keyof ThemeColors> = {
  primary: 'onPrimary',
  secondary: 'text',
  text: 'accent',
  danger: 'danger',
  gold: 'onGold',
};

export function Button({ label, onPress, variant = 'primary', loading = false, disabled = false }: ButtonProps) {
  const { colors } = useTheme();
  const blocked = loading || disabled;
  return (
    <PressableScale
      onPress={onPress}
      disabled={blocked}
      accessibilityLabel={label}
      accessibilityState={{ disabled: blocked, busy: loading }}
      style={[
        styles.button,
        variant === 'primary' && { backgroundColor: colors.primary },
        (variant === 'secondary' || variant === 'danger') && { borderWidth: 1, borderColor: colors.border },
        variant === 'gold' && { backgroundColor: palette.gold },
        variant === 'text' && styles.text,
        disabled && styles.disabled,
      ]}>
      {loading ? (
        <ActivityIndicator color={colors[labelColors[variant]]} />
      ) : (
        <AppText variant="label" color={labelColors[variant]} center>
          {label}
        </AppText>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { minHeight: minTouch },
  disabled: { opacity: 0.45 },
});
