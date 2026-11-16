import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from './theme';

/** Scrollable tab page with a large title, used by Map, Saints ID, Calendar and Profile. */
export function Page({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 32, paddingHorizontal: 16, gap: 14 }}>
      <View style={{ paddingHorizontal: 4, marginBottom: 4 }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: t.text }}>{title}</Text>
        {subtitle ? <Text style={{ fontSize: 14, color: t.muted, marginTop: 4 }}>{subtitle}</Text> : null}
      </View>
      {children}
    </ScrollView>
  );
}
