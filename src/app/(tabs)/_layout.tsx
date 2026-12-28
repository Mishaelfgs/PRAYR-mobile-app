import { Tabs } from 'expo-router';
import BookOpen from 'lucide-react-native/icons/book-open';
import ChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import HandHeart from 'lucide-react-native/icons/hand-heart';
import House from 'lucide-react-native/icons/house';
import UserRound from 'lucide-react-native/icons/user-round';
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius } from '@/constants/spacing';
import { fonts } from '@/constants/typography';
import { useTheme } from '@/hooks/use-theme';

const tabs: { name: string; title: string; icon: LucideIcon }[] = [
  { name: 'index', title: 'Home', icon: House },
  { name: 'prayers', title: 'My Prayers', icon: HandHeart },
  { name: 'journal', title: 'Journal', icon: BookOpen },
  { name: 'progress', title: 'Progress', icon: ChartNoAxesColumn },
  { name: 'profile', title: 'Profile', icon: UserRound },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingTop: 6,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      {tabs.map(({ name, title, icon: Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, focused }) => (
              <View style={[styles.icon, focused && { backgroundColor: colors.accentSoft }]}>
                <Icon size={21} color={color} strokeWidth={focused ? 2.2 : 1.7} />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: { width: 52, height: 28, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
