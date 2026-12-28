import { useRouter, type Href } from 'expo-router';
import BookOpen from 'lucide-react-native/icons/book-open';
import HandHeart from 'lucide-react-native/icons/hand-heart';
import Sparkles from 'lucide-react-native/icons/sparkles';
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/app-text';
import { PressableScale } from '@/components/common/pressable-scale';
import type { ThemeColors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { useTheme } from '@/hooks/use-theme';

interface Action {
  label: string;
  href: Href;
  icon: LucideIcon;
  tint: keyof ThemeColors;
  background: keyof ThemeColors;
}

const actions: Action[] = [
  { label: 'My Prayers', href: '/prayers', icon: HandHeart, tint: 'accent', background: 'accentSoft' },
  { label: 'Journal', href: '/journal', icon: BookOpen, tint: 'sage', background: 'sageSoft' },
  { label: 'Answered', href: '/answered-prayers', icon: Sparkles, tint: 'gold', background: 'goldSoft' },
];

export function QuickActions() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {actions.map(({ label, href, icon: Icon, tint, background }) => (
        <PressableScale
          key={label}
          onPress={() => router.navigate(href)}
          style={[styles.action, { backgroundColor: colors[background] }]}>
          <Icon size={24} strokeWidth={1.7} color={colors[tint]} />
          <AppText variant="label">{label}</AppText>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1, minHeight: 104, borderRadius: radius.lg, padding: spacing.lg, justifyContent: 'space-between' },
});
