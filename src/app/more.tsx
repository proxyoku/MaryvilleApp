import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BUILDING_KEYWORDS, CAMPUS_PLACES, CATEGORY_LABELS } from '@/data/campusMap';
import { CAMPUS_CONTACTS, PUBLIC_SAFETY, SAFETY_CONTACTS, STUDENT_SERVICE_CENTER, type Contact } from '@/data/maryville';
import { useHomeLayout } from '@/home/HomeLayoutContext';
import { ALL_SERVICE_IDS, SEARCH_KEYWORDS, SERVICES, type ServiceId } from '@/home/services';
import { Button, Card, ListGroup, Row, ToneIcon } from '@/ui/components';
import { radius, useTheme } from '@/ui/theme';

/** Every phone number the app knows, for search. Extensions (campus phones only) are left out. */
const ALL_CONTACTS: Contact[] = dedupe([
  ...SAFETY_CONTACTS,
  ...CAMPUS_CONTACTS,
  { name: 'Student Service Center', phone: STUDENT_SERVICE_CENTER.phone, note: 'Registration, records, financial aid' },
]).filter((c) => c.phone.replace(/[^0-9]/g, '').length >= 3);

function dedupe(list: Contact[]) {
  const seen = new Set<string>();
  return list.filter((c) => {
    if (seen.has(c.name)) return false;
    seen.add(c.name);
    return true;
  });
}

const MAX_RESULTS = 5;
const MAX_BUILDINGS = 8;

/** Every service, with search across services, campus buildings and phone numbers. Services not pinned to home are listed first. */
export default function More() {
  const t = useTheme();
  const router = useRouter();
  const { q = '' } = useLocalSearchParams<{ q?: string }>();
  const { shortcuts } = useHomeLayout();
  const [query, setQuery] = useState(q);
  const needle = normalize(query);

  const ids = useMemo(() => {
    const ordered = [...ALL_SERVICE_IDS.filter((id) => !shortcuts.includes(id)), ...shortcuts];
    if (!needle) return ordered;
    return ordered.filter((id) => matches(needle, SERVICES[id].name, SERVICES[id].description, SEARCH_KEYWORDS[id]));
  }, [needle, shortcuts]);

  // Buildings: matched on name, what's inside, nicknames and map number; best matches first.
  const places = useMemo(() => {
    if (!needle) return [];
    return CAMPUS_PLACES
      .map((p) => ({
        p,
        score: rank(needle, p.name, [p.inside, BUILDING_KEYWORDS[p.id], CATEGORY_LABELS[p.category], p.no ? `building ${p.no} #${p.no}` : undefined]),
      }))
      .filter((r) => r.score >= 0)
      .sort((a, b) => a.score - b.score || a.p.name.localeCompare(b.p.name))
      .slice(0, MAX_BUILDINGS)
      .map((r) => r.p);
  }, [needle]);

  const contacts = useMemo(
    () => (needle ? ALL_CONTACTS.filter((c) => matches(needle, c.name, c.note, c.phone)).slice(0, MAX_RESULTS) : []),
    [needle],
  );

  const open = (id: ServiceId) => {
    if (id === 'saintsid') {
      router.dismissAll();
      router.navigate('/id');
    } else router.push({ pathname: '/service/[id]', params: { id } });
  };

  const nothing = needle && ids.length === 0 && places.length === 0 && contacts.length === 0;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      <View style={[styles.search, { backgroundColor: t.surface, borderColor: t.line }]}>
        <Feather name="search" size={18} color={t.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search services, buildings, offices, phone numbers" placeholderTextColor={t.muted}
          style={[styles.input, { color: t.text }]} accessibilityLabel="Search services, buildings and phone numbers" returnKeyType="search" clearButtonMode="while-editing" />
      </View>

      {nothing ? (
        <Card>
          <Text style={{ color: t.muted }}>Nothing matches “{query}”. Try “food”, “wifi”, “public safety” or a building name like “Buder”.</Text>
        </Card>
      ) : null}

      {ids.length > 0 ? (
        <Card style={{ paddingHorizontal: 8 }}>
          <View style={styles.grid}>
            {ids.map((id) => (
              <Pressable key={id} onPress={() => open(id)} style={styles.tile} accessibilityRole="button"
                accessibilityLabel={SERVICES[id].name} accessibilityHint={SERVICES[id].description}>
                <ToneIcon icon={SERVICES[id].icon} tone={SERVICES[id].tone} />
                <Text style={{ color: t.text, fontSize: 13, fontWeight: '500', textAlign: 'center' }} numberOfLines={1}>{SERVICES[id].name}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      {places.length > 0 ? (
        <>
          <Text style={[styles.heading, { color: t.text }]} accessibilityRole="header">Buildings</Text>
          <ListGroup>
            {places.map((p, i) => (
              <Row key={p.id} first={i === 0} title={p.name}
                detail={[p.no ? `Building ${p.no}` : null, CATEGORY_LABELS[p.category], p.inside].filter(Boolean).join(' · ')}
                onPress={() => router.navigate({ pathname: '/map', params: { building: p.id } })}
                right={<Feather name="map-pin" size={16} color={t.muted} />} />
            ))}
          </ListGroup>
        </>
      ) : null}

      {contacts.length > 0 ? (
        <>
          <Text style={[styles.heading, { color: t.text }]} accessibilityRole="header">Phone numbers</Text>
          <ListGroup>
            {contacts.map((c, i) => (
              <Row key={c.name} first={i === 0} title={c.name} detail={c.note ? `${c.phone} · ${c.note}` : c.phone}
                onPress={() => Linking.openURL(`tel:${c.phone.replace(/[^0-9]/g, '')}`)}
                right={<Text style={{ color: t.accentText, fontWeight: '700', fontSize: 13 }}>Call</Text>} />
            ))}
          </ListGroup>
        </>
      ) : null}

      {!needle ? (
        <Card onPress={() => Linking.openURL(`tel:${PUBLIC_SAFETY.phone.replace(/[^0-9]/g, '')}`)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <ToneIcon icon="shield" tone="green" size={40} iconSize={18} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>Public Safety, 24/7</Text>
              <Text style={{ color: t.muted, fontSize: 13 }}>{PUBLIC_SAFETY.phone} · Tap to call</Text>
            </View>
          </View>
        </Card>
      ) : null}

      <Button label="Customize home screen" variant="secondary" onPress={() => router.push('/customize')} />
    </ScrollView>
  );
}

/**
 * Lowercases and strips punctuation so "Louie’s", "louies" and "LOUIES" all match,
 * and "&" matches "and" ("Design & Visual Art" ↔ "design and visual art").
 */
function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9#]+/g, ' ')
    .trim();
}

/** True if every word the student typed appears somewhere in the given fields. */
function matches(needle: string, ...fields: (string | undefined)[]) {
  const haystack = normalize(fields.filter(Boolean).join(' '));
  return needle.split(' ').every((word) => haystack.includes(word));
}

/**
 * How well a building matches, lower is better; -1 means no match.
 * 0 = name starts with the search, 1 = a word in the name starts with it,
 * 2 = every word is in the name, 3 = found in what's inside / nicknames.
 */
function rank(needle: string, name: string, extra: (string | undefined)[]) {
  const n = normalize(name);
  if (n.startsWith(needle)) return 0;
  if (n.split(' ').some((w) => w.startsWith(needle.split(' ')[0])) && matches(needle, name)) return 1;
  if (matches(needle, name)) return 2;
  if (matches(needle, name, ...extra)) return 3;
  return -1;
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, paddingHorizontal: 14, height: 46, borderWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, fontSize: 15, height: '100%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: '33.333%', alignItems: 'center', gap: 8, paddingVertical: 10 },
  heading: { fontSize: 17, fontWeight: '800', marginTop: 4 },
});
