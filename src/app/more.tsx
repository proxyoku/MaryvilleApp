import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useHomeLayout } from '@/home/HomeLayoutContext';
import { ALL_SERVICE_IDS, SERVICES, type ServiceId } from '@/home/services';
import { Button, Card, ToneIcon } from '@/ui/components';
import { radius, useTheme } from '@/ui/theme';

/** Every service, with search. Services not pinned to home are listed first. */
export default function More() {
  const t = useTheme();
  const router = useRouter();
  const { q = '' } = useLocalSearchParams<{ q?: string }>();
  const { shortcuts } = useHomeLayout();
  const [query, setQuery] = useState(q);

  const ids = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const ordered = [...ALL_SERVICE_IDS.filter((id) => !shortcuts.includes(id)), ...shortcuts];
    if (!needle) return ordered;
    return ordered.filter((id) => `${SERVICES[id].name} ${SERVICES[id].description}`.toLowerCase().includes(needle));
  }, [query, shortcuts]);

  const open = (id: ServiceId) => {
    if (id === 'saintsid') {
      router.dismissAll();
      router.navigate('/id');
    } else router.push({ pathname: '/service/[id]', params: { id } });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      <View style={[styles.search, { backgroundColor: t.surface, borderColor: t.line }]}>
        <Feather name="search" size={18} color={t.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search services" placeholderTextColor={t.muted} style={[styles.input, { color: t.text }]} />
      </View>
      <Card style={{ paddingHorizontal: 8 }}>
        {ids.length === 0 ? (
          <Text style={{ color: t.muted, padding: 8 }}>No services match “{query}”. Try “food”, “parking” or “grades”.</Text>
        ) : (
          <View style={styles.grid}>
            {ids.map((id) => (
              <Pressable key={id} onPress={() => open(id)} style={styles.tile} accessibilityRole="button" accessibilityLabel={SERVICES[id].name}>
                <ToneIcon icon={SERVICES[id].icon} tone={SERVICES[id].tone} />
                <Text style={{ color: t.text, fontSize: 13, fontWeight: '500', textAlign: 'center' }} numberOfLines={1}>{SERVICES[id].name}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </Card>
      <Button label="Customize home screen" variant="secondary" onPress={() => router.push('/customize')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, paddingHorizontal: 14, height: 46, borderWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, fontSize: 15, height: '100%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: '33.333%', alignItems: 'center', gap: 8, paddingVertical: 10 },
});
