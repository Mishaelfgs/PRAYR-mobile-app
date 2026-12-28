import { useColorScheme } from 'react-native';

import { darkColors, lightColors } from '@/constants/colors';
import { usePreferences } from '@/hooks/use-preferences';

export function useTheme() {
  const system = useColorScheme();
  const { theme } = usePreferences().preferences;
  const isDark = theme === 'system' ? system === 'dark' : theme === 'dark';
  return { isDark, colors: isDark ? darkColors : lightColors };
}
