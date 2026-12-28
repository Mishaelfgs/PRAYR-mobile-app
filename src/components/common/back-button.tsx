import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { Pressable, StyleSheet } from 'react-native';

import { minTouch } from '@/constants/spacing';
import { useGoBack } from '@/hooks/use-go-back';
import { useTheme } from '@/hooks/use-theme';

export function BackButton() {
  const { colors } = useTheme();
  const goBack = useGoBack();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack} style={styles.button}>
      <ArrowLeft size={24} color={colors.text} strokeWidth={1.8} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Pulled left so the arrow, not its touch area, lines up with the text below.
  button: { width: minTouch, height: minTouch, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
});
