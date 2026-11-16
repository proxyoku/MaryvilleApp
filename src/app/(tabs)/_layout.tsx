import { Feather } from '@expo/vector-icons';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/ui/theme';

type TabDef = { name: string; label: string; icon: ComponentProps<typeof Feather>['name']; center?: boolean };

const TABS: TabDef[] = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'map', label: 'Map', icon: 'map-pin' },
  { name: 'id', label: 'Saints ID', icon: 'maximize', center: true },
  { name: 'calendar', label: 'Calendar', icon: 'calendar' },
  { name: 'profile', label: 'Profile', icon: 'user' },
];

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.label }} />
      ))}
    </Tabs>
  );
}

/** Bottom bar from the mockup, with the raised Saints ID button in the middle. */
function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: t.surface, borderTopColor: t.line, paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, i) => {
        const tab = TABS.find((x) => x.name === route.name);
        if (!tab) return null;
        const focused = state.index === i;
        const color = focused ? t.accentText : t.muted;
        return (
          <Pressable
            key={route.key}
            onPress={() => navigateToTab(route.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            style={styles.tab}
          >
            {tab.center ? (
              <View style={[styles.fab, { backgroundColor: t.red, borderColor: t.surface }]}>
                <Feather name={tab.icon} size={24} color="#FFFFFF" />
              </View>
            ) : (
              <Feather name={tab.icon} size={22} color={color} />
            )}
            <Text style={[styles.label, { color }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 4 },
  label: { fontSize: 11, fontWeight: '600' },
  fab: {
    width: 56, height: 56, borderRadius: 18, marginTop: -30, borderWidth: 5,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#C8102E', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
});
