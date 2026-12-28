import { Text, type TextProps } from 'react-native';

import type { ThemeColors } from '@/constants/colors';
import { typography, type TextVariant } from '@/constants/typography';
import { useTheme } from '@/hooks/use-theme';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: keyof ThemeColors;
  center?: boolean;
}

const headings: TextVariant[] = ['hero', 'title', 'heading'];

export function AppText({ variant = 'body', color = 'text', center, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      accessibilityRole={headings.includes(variant) ? 'header' : undefined}
      style={[typography[variant], { color: colors[color] }, center && { textAlign: 'center' }, style]}
      {...rest}
    />
  );
}
