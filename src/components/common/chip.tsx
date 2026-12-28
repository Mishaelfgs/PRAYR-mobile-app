import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { minTouch, radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** "radio" when only one of the group can be chosen. */
  role?: 'checkbox' | 'radio';
}

export function Chip({ label, selected, onPress, role = 'checkbox' }: ChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: colors.surface, borderColor: colors.border },
        selected && { backgroundColor: colors.accentSoft, borderColor: colors.accent },
      ]}>
      <AppText variant="label" color={selected ? 'accent' : 'text'}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: minTouch,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
