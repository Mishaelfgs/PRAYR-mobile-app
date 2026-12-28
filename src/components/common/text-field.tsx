import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { minTouch, radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/hooks/use-theme';

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
}

export function TextField({ label, error, secureTextEntry, multiline, style, ...rest }: TextFieldProps) {
  const { colors, isDark } = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const RevealIcon = revealed ? EyeOff : Eye;
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.box,
          { backgroundColor: colors.surface, borderColor: error ? colors.danger : focused ? colors.accent : colors.border },
        ]}>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          secureTextEntry={secureTextEntry && !revealed}
          multiline={multiline}
          {...rest}
          onFocus={(event) => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          style={[styles.input, typography.body, { color: colors.text }, multiline && styles.multiline, style]}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            onPress={() => setRevealed(!revealed)}
            style={styles.reveal}>
            <RevealIcon size={20} color={colors.textMuted} strokeWidth={1.7} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md },
  // The box border shows focus, so the browser preview's own outline is redundant.
  input: { flex: 1, minHeight: 54, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, outlineWidth: 0 },
  multiline: { minHeight: 112, textAlignVertical: 'top' },
  reveal: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
});
