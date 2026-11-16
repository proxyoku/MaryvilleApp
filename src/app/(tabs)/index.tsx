import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { useData, useLoad } from '@/data/DataContext';
import { useHomeLayout } from '@/home/HomeLayoutContext';
import { SERVICES, type ServiceId } from '@/home/services';
import { Card, formatTime, ListGroup, Pill, relativeDay, Row, SampleNote, SectionHeader, ToneIcon } from '@/ui/components';
import { MaryvilleMark } from '@/ui/MaryvilleMark';
import { radius, useTheme } from '@/ui/theme';

export default function Home() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuth();
  const { isSample } = useData();
  const { audience, shortcuts } = useHomeLayout();
  const [query, setQuery] = useState('');

  const balances = useLoad((s) => s.balances());
  const schedule = useLoad((s) => s.schedule());
  const dining = useLoad((s) => s.dining());
  const parking = useLoad((s) => s.parking());
  const assignments = useLoad((s) => s.assignments());

  const now = new Date();
  const part = now.getHours() < 12 ? 'morning' : now.getHours() < 17 ? 'afternoon' : 'evening';
  const firstName = session?.user.firstName || 'Saint';
  const nextClass = schedule.data?.find((c) => new Date(c.startsAt) > now) ?? schedule.data?.[0];
  const commuterLot = parking.data?.[0];

  const open = (id: ServiceId) => {
    if (id === 'saintsid') router.navigate('/id');
    else router.push({ pathname: '/service/[id]', params: { id } });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
      {/* Red header */}
      <View style={[styles.hero, { backgroundColor: t.red, paddingTop: insets.top + 16 }]}>
        <View style={styles.brandRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={styles.logo}><MaryvilleMark /></View>
            <View>
              <Text style={styles.brand}>Maryville</Text>
              <Text style={styles.brandSub}>UNIVERSITY</Text>
            </View>
          </View>
          <Pressable onPress={() => router.push('/notifications')} style={styles.bell} accessibilityLabel="Notifications">
            <Feather name="bell" size={20} color="#FFFFFF" />
            <View style={[styles.dot, { borderColor: t.red }]} />
          </Pressable>
        </View>
        <Text style={styles.date}>{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        <Text style={styles.greet}>Good {part}, {firstName}</Text>
        <View style={styles.search}>
          <Feather name="search" size={18} color="#7A7680" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search buildings, events, services…"
            placeholderTextColor="#7A7680"
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={() => query.trim() && router.push({ pathname: '/more', params: { q: query.trim() } })}
          />
        </View>
      </View>

      <View style={styles.body}>
        {/* Service shortcuts */}
        <Card style={{ marginTop: -46, paddingHorizontal: 8, paddingTop: 12 }}>
          <View style={styles.gridHead}>
            <View style={[styles.chip, { backgroundColor: t.chip }]}>
              <Text style={{ color: t.muted, fontSize: 11, fontWeight: '700' }}>{audience === 'commuter' ? 'Commuter view' : 'On-campus view'}</Text>
            </View>
            <Pressable onPress={() => router.push('/customize')} hitSlop={10} accessibilityRole="button">
              <Text style={{ color: t.accentText, fontWeight: '700', fontSize: 13 }}>Edit</Text>
            </Pressable>
          </View>
          <View style={styles.grid}>
            {shortcuts.map((id) => {
              const s = SERVICES[id];
              return (
                <Pressable key={id} onPress={() => open(id)} style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.95 }] }]} accessibilityRole="button" accessibilityLabel={s.name}>
                  <ToneIcon icon={s.icon} tone={s.tone} />
                  <Text style={[styles.tileLabel, { color: t.text }]} numberOfLines={1}>{s.name}</Text>
                </Pressable>
              );
            })}
            <Pressable onPress={() => router.push('/more')} style={styles.tile} accessibilityRole="button" accessibilityLabel="More services">
              <ToneIcon icon="grid" tone="red" />
              <Text style={[styles.tileLabel, { color: t.text }]}>More</Text>
            </Pressable>
          </View>
        </Card>

        {isSample ? <SampleNote /> : null}

        {/* Summary cards */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {audience === 'resident' ? (
            <Card style={{ flex: 1 }} onPress={() => open('dining')}>
              <ToneIcon icon="credit-card" tone="red" size={34} iconSize={16} />
              <Text style={[styles.k, { color: t.muted }]}>Dining Dollars</Text>
              <Text style={[styles.v, { color: t.text }]}>{balances.data ? `$${balances.data.diningDollars.toFixed(2)}` : '—'}</Text>
              <Text style={[styles.s, { color: t.muted }]} numberOfLines={1}>{balances.data ? `${balances.data.mealSwipesLeft} meal swipes left` : ' '}</Text>
            </Card>
          ) : (
            <Card style={{ flex: 1 }} onPress={() => open('parking')}>
              <ToneIcon icon="navigation" tone="blue" size={34} iconSize={16} />
              <Text style={[styles.k, { color: t.muted }]}>{commuterLot?.name ?? 'Parking'}</Text>
              <Text style={[styles.v, { color: t.text }]}>{commuterLot ? `${commuterLot.open} open` : '—'}</Text>
              <Text style={[styles.s, { color: t.muted }]} numberOfLines={1}>{commuterLot ? `of ${commuterLot.capacity} spaces` : ' '}</Text>
            </Card>
          )}
          <Card style={{ flex: 1 }} onPress={() => router.navigate('/calendar')}>
            <ToneIcon icon="clock" tone="blue" size={34} iconSize={16} />
            <Text style={[styles.k, { color: t.muted }]}>Next Class</Text>
            <Text style={[styles.v, { color: t.text }]}>{nextClass ? formatTime(nextClass.startsAt) : '—'}</Text>
            <Text style={[styles.s, { color: t.muted }]} numberOfLines={1}>{nextClass ? `${relativeDay(nextClass.startsAt) === 'Today' ? '' : relativeDay(nextClass.startsAt) + ' · '}${nextClass.course} · ${nextClass.location}` : ' '}</Text>
          </Card>
        </View>

        {/* Resident: dining. Commuter: parking. */}
        {audience === 'resident' ? (
          <>
            <SectionHeader title="Dining Hours" action="Menus" onAction={() => open('dining')} />
            <ListGroup>
              {(dining.data ?? []).slice(0, 2).map((d, i) => (
                <Row key={d.id} first={i === 0} title={d.name} detail={d.detail} onPress={() => open('dining')}
                  left={<ToneIcon icon="coffee" tone="amber" size={40} iconSize={18} />}
                  right={<Pill label={d.status === 'open' ? 'Open' : 'Closed'} kind={d.status === 'open' ? 'ok' : 'off'} />} />
              ))}
            </ListGroup>
          </>
        ) : (
          <>
            <SectionHeader title="Getting to Campus" action="All lots" onAction={() => open('parking')} />
            <ListGroup>
              {(parking.data ?? []).slice(0, 2).map((p, i) => (
                <Row key={p.id} first={i === 0} title={p.name} detail={`${p.open} of ${p.capacity} spaces open`} onPress={() => open('parking')}
                  left={<ToneIcon icon="navigation" tone="blue" size={40} iconSize={18} />}
                  right={<Pill label={p.open === 0 ? 'Full' : p.open < 15 ? 'Filling' : 'Open'} kind={p.open === 0 ? 'off' : p.open < 15 ? 'warn' : 'ok'} />} />
              ))}
            </ListGroup>
          </>
        )}

        <SectionHeader title="Due in Canvas" action="View all" onAction={() => open('canvas')} />
        <ListGroup>
          {(assignments.data ?? []).slice(0, 2).map((a, i) => {
            const day = relativeDay(a.dueAt);
            return (
              <Row key={a.id} first={i === 0} title={a.title} detail={`${a.course} · due ${formatTime(a.dueAt)}`} onPress={() => open('canvas')}
                left={<ToneIcon icon="book-open" tone="orange" size={40} iconSize={18} />}
                right={<Pill label={day} kind={day === 'Today' ? 'warn' : 'off'} />} />
            );
          })}
        </ListGroup>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingBottom: 64 },
  brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#FFFFFF', fontWeight: '800', fontSize: 17 },
  brandSub: { color: '#FFFFFF', opacity: 0.85, fontSize: 10, letterSpacing: 2.5, marginTop: 2 },
  bell: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: '#FFC24B', borderWidth: 2 },
  date: { color: '#FFFFFF', opacity: 0.9, fontSize: 13, fontWeight: '500', marginTop: 24 },
  greet: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', marginTop: 6, marginBottom: 18 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: radius.md, paddingHorizontal: 14, height: 48 },
  searchInput: { flex: 1, fontSize: 15, color: '#17161A', height: '100%' },
  body: { paddingHorizontal: 16, gap: 14 },
  gridHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: '33.333%', alignItems: 'center', gap: 8, paddingVertical: 10 },
  tileLabel: { fontSize: 13, fontWeight: '500' },
  k: { fontSize: 12, fontWeight: '500', marginTop: 16 },
  v: { fontSize: 22, fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] },
  s: { fontSize: 12, marginTop: 4 },
});
