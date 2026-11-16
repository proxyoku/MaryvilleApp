import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CAMPUS_HUB, CATEGORY_LABELS, CATEGORY_STYLE, directionsUrl, type CampusPlace, type Category,
} from '@/data/campusMap';
import {
  arrivalTime, bearing, compassWord, distance, distanceToPath, formatDistance, nextPointAlong, pathAhead, remainingAlong, walkingMinutes,
} from '@/map/geo';
import { getWalkingRoute, turnIcon, upcomingStep, type WalkingRoute } from '@/map/route';
import { usePins } from '@/map/PinOverrides';
import { useLiveLocation } from '@/map/useLiveLocation';
import { useSimulatedWalk } from '@/map/useSimulatedWalk';
import { useVoiceGuidance } from '@/map/useVoiceGuidance';
import { Button, ListGroup, Row } from '@/ui/components';
import { CampusMapView } from '@/ui/CampusMapView';
import { ROUTE_BLUE, type MapStyle } from '@/ui/mapShared';
import { radius, useTheme } from '@/ui/theme';

const FILTERS = Object.keys(CATEGORY_LABELS) as Category[];
const MAP_STYLE_OPTIONS: [MapStyle, string][] = [['campus', 'Campus map'], ['satellite', 'Satellite'], ['standard', 'Streets']];
const ON_CAMPUS_METERS = 1500;
const ARRIVED_METERS = 20; // live GPS: about the accuracy of a phone outdoors plus the pin
const ARRIVED_METERS_PREVIEW = 12;
const OFF_ROUTE_METERS = 35; // farther than this from the route = recalculate it
const REROUTE_EVERY_MS = 15000;
const NAV_GREEN = '#1E4D36';

type Mode = 'browse' | 'preview' | 'navigate';

const markNow = (ref: { current: number }) => { ref.current = Date.now(); };
const msSince = (ref: { current: number }) => Date.now() - ref.current;

/**
 * Campus map that works like Apple Maps: building pins, search and filters,
 * a live blue dot with heading, and turn-on walking navigation with a tilted
 * 3D camera, distance and arrival time. If you're not on campus (or in demo
 * mode) "Preview walk" animates the walk so you can see how it works.
 */
export default function MapScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { building } = useLocalSearchParams<{ building?: string }>();

  const [selectedId, setSelectedId] = useState<string | null>(building ?? null);
  const [lastParam, setLastParam] = useState(building);
  if (building !== lastParam) {
    setLastParam(building);
    setSelectedId(building ?? null);
  }

  const { places: CAMPUS_PLACES } = usePins(); // includes pins the team recorded on campus
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Category | null>(null);
  const [mode, setMode] = useState<Mode>('browse');
  const [route, setRoute] = useState<WalkingRoute | null>(null);
  const [fromHub, setFromHub] = useState(false);
  const [simulate, setSimulate] = useState(false);
  const [follow, setFollow] = useState(false);
  const [threeD, setThreeD] = useState(false);
  // Open on Maryville's official campus map; students can switch to satellite or the plain map.
  const [mapStyle, setMapStyle] = useState<MapStyle>('campus');
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [panelH, setPanelH] = useState(260);
  const [topH, setTopH] = useState(120);
  const [muted, setMuted] = useState(false);
  const lastReroute = useRef(0);

  const live = useLiveLocation();
  const sim = useSimulatedWalk(route?.path ?? null, mode === 'navigate' && simulate);
  const onCampus = !!live.coord && distance(live.coord, CAMPUS_HUB) < ON_CAMPUS_METERS;

  const liveUser = live.coord ? { coord: live.coord, heading: live.heading, accuracy: live.accuracy } : null;
  // Navigating: the phone's real GPS position (or the pretend walker in Preview walk).
  // Browsing: show the blue dot only when the student is on campus.
  const user =
    mode === 'navigate' && simulate
      ? sim ? { coord: sim.coord, heading: sim.heading, accuracy: null } : null
      : mode === 'browse' && !onCampus
        ? null
        : liveUser;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CAMPUS_PLACES.filter(
      (p) => (!filter || p.category === filter) && (!q || `${p.no ?? ''} ${p.name} ${p.inside ?? ''}`.toLowerCase().includes(q)),
    );
  }, [query, filter, CAMPUS_PLACES]);
  const selected = CAMPUS_PLACES.find((p) => p.id === selectedId) ?? null;

  // Navigation numbers
  const dest = selected?.position ?? null;
  const remaining =
    route && user ? (route.kind === 'direct' && dest ? distance(user.coord, dest) : remainingAlong(route.path, user.coord)) : route?.meters ?? 0;
  const arrived = mode === 'navigate' && !!user && remaining < (simulate ? ARRIVED_METERS_PREVIEW : ARRIVED_METERS);
  const nextPoint = route && user ? nextPointAlong(route.path, user.coord) : dest;
  const headTo = user && nextPoint ? bearing(user.coord, nextPoint) : 0;
  const turn = user?.heading != null ? headTo - user.heading : 0; // arrow relative to where you face
  // Turn-by-turn instruction when the route came from Apple / Google (e.g. "Turn left onto …").
  const next = mode === 'navigate' && route && user ? upcomingStep(route, user.coord) : null;

  // The route as drawn: while walking, only the part still ahead (it shrinks as you go).
  const shownRoute =
    route && mode === 'navigate' && user
      ? { ...route, path: route.kind === 'direct' && dest ? [user.coord, dest] : pathAhead(route.path, user.coord) }
      : route;

  // Off the route? Recalculate from where the student actually is, like a GPS ("Rerouting…").
  useEffect(() => {
    if (mode !== 'navigate' || simulate || arrived || !route || route.kind !== 'walkways' || !live.coord || !dest) return;
    if (distanceToPath(route.path, live.coord) < OFF_ROUTE_METERS) return;
    if (msSince(lastReroute) < REROUTE_EVERY_MS) return;
    markNow(lastReroute);
    getWalkingRoute(live.coord, dest).then(setRoute).catch(() => {});
  }, [mode, simulate, arrived, route, live.coord, dest]);

  // Keep the screen on while navigating, and buzz on arrival.
  useEffect(() => {
    if (mode !== 'navigate') return;
    activateKeepAwakeAsync('navigation').catch(() => {});
    return () => {
      deactivateKeepAwake('navigation').catch(() => {});
    };
  }, [mode]);
  useEffect(() => {
    if (arrived) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [arrived]);

  useVoiceGuidance({
    active: mode === 'navigate',
    muted,
    destination: selected?.name ?? null,
    firstInstruction: route?.steps[0]?.instruction ?? (route && route.path.length > 1 ? `Head ${compassWord(bearing(route.path[0], route.path[1]))}.` : null),
    next: next ? { instruction: next.step.instruction, meters: next.meters } : null,
    arrived,
  });

  async function showDirections(place: CampusPlace) {
    if (!place.position) return;
    setLoadingRoute(true);
    // Start from where the phone actually is. Only without a location fix do we fall back
    // to the Donius University Center (and then only Preview walk is offered).
    const startAtHub = !live.coord;
    const from = live.coord ?? CAMPUS_HUB;
    const r = await getWalkingRoute(from, place.position);
    setLoadingRoute(false);
    setFromHub(startAtHub);
    setRoute(r);
    setFollow(false);
    setMode('preview');
  }
  function start(preview: boolean) {
    // Live: follows the phone's real GPS as the student walks. Preview: animated demo walk.
    setSimulate(preview || fromHub || !live.coord);
    markNow(lastReroute);
    setFollow(true);
    setMode('navigate');
  }
  function end() {
    setMode('browse');
    setRoute(null);
    setSimulate(false);
    setFollow(false);
  }

  const showSearch = mode === 'browse';

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <CampusMapView
        places={mode === 'browse' ? visible : CAMPUS_PLACES}
        selectedId={selectedId}
        onSelect={(id) => mode === 'browse' && setSelectedId(id)}
        user={user}
        route={shownRoute}
        follow={follow && !!user}
        navigating={mode === 'navigate'}
        threeD={threeD}
        mapStyle={mapStyle}
        onUserPan={() => follow && setFollow(false)}
        padding={{ top: topH, bottom: panelH }}
      />

      {/* Top: search + filters, or the navigation banner */}
      <View style={[styles.top, { paddingTop: insets.top + 10 }]} pointerEvents="box-none"
        onLayout={(e) => setTopH(e.nativeEvent.layout.height)}>
        {showSearch ? (
          <>
            <View style={[styles.search, { backgroundColor: t.surface }]}>
              <Feather name="search" size={18} color={t.muted} />
              <TextInput value={query} onChangeText={(v) => { setQuery(v); setSelectedId(null); }}
                placeholder="Search Maryville" placeholderTextColor={t.muted} style={[styles.input, { color: t.text }]} returnKeyType="search" />
              {query ? (
                <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search" hitSlop={8}>
                  <Feather name="x" size={18} color={t.muted} />
                </Pressable>
              ) : null}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
              {FILTERS.map((c) => {
                const on = filter === c;
                const st = CATEGORY_STYLE[c];
                return (
                  <Pressable key={c} onPress={() => { setFilter(on ? null : c); setSelectedId(null); }}
                    accessibilityRole="button" accessibilityState={{ selected: on }}
                    style={[styles.chip, { backgroundColor: on ? st.color : t.surface }]}>
                    <Feather name={st.icon} size={13} color={on ? '#FFFFFF' : st.color} />
                    <Text style={{ color: on ? '#FFFFFF' : t.text, fontWeight: '700', fontSize: 13 }}>{CATEGORY_LABELS[c]}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={[styles.styleSeg, { backgroundColor: t.surface }]}>
              {MAP_STYLE_OPTIONS.map(([value, label]) => {
                const on = mapStyle === value;
                return (
                  <Pressable key={value} onPress={() => setMapStyle(value)} accessibilityRole="button" accessibilityState={{ selected: on }}
                    style={[styles.styleBtn, on && { backgroundColor: t.red }]}>
                    <Text style={{ color: on ? '#FFFFFF' : t.text, fontWeight: '700', fontSize: 12.5 }}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : mode === 'navigate' && selected ? (
          <View style={[styles.banner, { backgroundColor: NAV_GREEN }]}>
            {!user ? (
              <>
                <Feather name="crosshair" size={34} color="#FFFFFF" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerBig}>Finding you…</Text>
                  <Text style={styles.bannerSub}>Waiting for a GPS signal. Step outside if you can.</Text>
                </View>
              </>
            ) : arrived ? (
              <>
                <Feather name="flag" size={34} color="#FFFFFF" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerBig}>Arrived</Text>
                  <Text style={styles.bannerSub} numberOfLines={2}>{selected.name}</Text>
                </View>
              </>
            ) : next ? (
              <>
                <Feather name={turnIcon(next.step.instruction)} size={40} color="#FFFFFF" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerBig}>{formatDistance(next.meters)}</Text>
                  <Text style={styles.bannerSub} numberOfLines={2}>{next.step.instruction}</Text>
                </View>
              </>
            ) : (
              <>
                <View style={{ transform: [{ rotate: `${turn}deg` }] }}>
                  <Feather name="arrow-up" size={40} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerBig}>{formatDistance(remaining)}</Text>
                  <Text style={styles.bannerSub} numberOfLines={2}>Head {compassWord(headTo)} to {selected.name}</Text>
                  {route?.kind === 'direct' ? <Text style={styles.bannerNote}>Straight-line guide. Stay on campus paths.</Text> : null}
                </View>
              </>
            )}
            <Pressable onPress={() => setMuted(!muted)} hitSlop={10} accessibilityRole="button"
              accessibilityLabel={muted ? 'Turn on spoken directions' : 'Mute spoken directions'} style={styles.mute}>
              <Feather name={muted ? 'volume-x' : 'volume-2'} size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : null}
        {mode === 'navigate' && !simulate && user ? (
          <View style={[styles.previewTag, { backgroundColor: t.surface }]}>
            <View style={styles.liveDot} />
            <Text style={{ color: t.text, fontSize: 12, fontWeight: '700' }}>
              Live GPS{user.accuracy != null ? ` · ±${Math.round(user.accuracy * 3.28)} ft` : ''}
            </Text>
          </View>
        ) : null}
        {mode === 'navigate' && simulate ? (
          <View style={[styles.previewTag, { backgroundColor: t.surface }]}>
            <Feather name="play-circle" size={14} color={ROUTE_BLUE} />
            <Text style={{ color: t.text, fontSize: 12, fontWeight: '700' }}>
              Preview walk{fromHub ? ' from Donius University Center' : ''}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Map controls, like the buttons on the right side of Apple Maps */}
      <View style={[styles.controls, { bottom: panelH + 14, backgroundColor: t.surface }]}>
        <ControlButton
          icon={follow ? 'navigation-2' : 'navigation'}
          label={follow ? 'Following you' : 'Show my location'}
          active={follow}
          disabled={!user}
          onPress={() => setFollow(true)}
        />
        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <ControlButton text={threeD ? '2D' : '3D'} label={threeD ? 'Switch to 2D' : 'Switch to 3D'} onPress={() => setThreeD(!threeD)} />

      </View>
      {live.permission === 'denied' && mode === 'browse' ? (
        <Text style={[styles.locNote, { bottom: panelH + 16, color: t.muted, backgroundColor: t.surface }]}>
          Turn on Location for Maryville in Settings to see yourself on the map.
        </Text>
      ) : null}

      {/* Bottom sheet */}
      <View style={[styles.sheet, { backgroundColor: t.bg }, mode === 'browse' && !selected && { height: '40%' }]}
        onLayout={(e) => setPanelH(e.nativeEvent.layout.height)}>
        <View style={[styles.grabber, { backgroundColor: t.line }]} />
        {mode === 'navigate' && selected ? (
          <NavFooter remaining={remaining} arrived={arrived} onEnd={end} />
        ) : mode === 'preview' && selected && route ? (
          <RoutePreview place={selected} route={route} fromHub={fromHub} onCampus={onCampus} locationOff={live.permission === 'denied'}
            onGo={() => start(false)} onPreview={() => start(true)} onCancel={end} />
        ) : selected ? (
          <PlaceCard place={selected} loading={loadingRoute} onDirections={() => showDirections(selected)} onClose={() => setSelectedId(null)} />
        ) : (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
            <Text style={[styles.caps, { color: t.muted }]}>{visible.length} {visible.length === 1 ? 'place' : 'places'} on campus</Text>
            <ListGroup>
              {visible.map((p, i) => (
                <Row key={p.id} first={i === 0} title={p.name} onPress={() => setSelectedId(p.id)}
                  detail={[p.no ? `Building ${p.no}` : null, p.inside, p.position ? null : 'Not pinned yet'].filter(Boolean).join(' · ')}
                  left={<CategoryBadge place={p} />} />
              ))}
              {visible.length === 0 ? <Row first title="No places match" detail="Try a building name or number." /> : null}
            </ListGroup>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

function ControlButton({ icon, text, label, onPress, active, disabled }: {
  icon?: 'navigation' | 'navigation-2'; text?: string; label: string; onPress: () => void; active?: boolean; disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} style={[styles.control, disabled && { opacity: 0.35 }]}>
      {icon ? <Feather name={icon} size={20} color={active ? ROUTE_BLUE : t.text} /> : <Text style={{ color: t.text, fontWeight: '800', fontSize: 14 }}>{text}</Text>}
    </Pressable>
  );
}

function CategoryBadge({ place, size = 36 }: { place: CampusPlace; size?: number }) {
  const st = CATEGORY_STYLE[place.category];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: st.color, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={st.icon} size={size * 0.45} color="#FFFFFF" />
    </View>
  );
}

function SheetHeader({ place, onClose }: { place: CampusPlace; onClose?: () => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <CategoryBadge place={place} size={44} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 19 }} numberOfLines={2}>{place.name}</Text>
        <Text style={{ color: t.muted, fontSize: 13, marginTop: 2 }}>
          {[CATEGORY_LABELS[place.category], place.no ? `Building ${place.no}` : null, place.inside].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {onClose ? (
        <Pressable onPress={onClose} accessibilityLabel="Close" hitSlop={8} style={[styles.close, { backgroundColor: t.chip }]}>
          <Feather name="x" size={16} color={t.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

function PlaceCard({ place, loading, onDirections, onClose }: { place: CampusPlace; loading: boolean; onDirections: () => void; onClose: () => void }) {
  const t = useTheme();
  return (
    <View style={styles.card}>
      <SheetHeader place={place} onClose={onClose} />
      {place.position ? (
        <Button label={loading ? 'Finding a route…' : 'Directions'} onPress={onDirections} disabled={loading} />
      ) : (
        <>
          <Text style={{ color: t.muted, fontSize: 13 }}>This building isn’t pinned on the map yet, so in-app directions aren’t available.</Text>
          <Button label="Search in Maps" variant="secondary" onPress={() => Linking.openURL(directionsUrl(place))} />
        </>
      )}
    </View>
  );
}

function RoutePreview({ place, route, fromHub, onCampus, locationOff, onGo, onPreview, onCancel }: {
  place: CampusPlace; route: WalkingRoute; fromHub: boolean; onCampus: boolean; locationOff: boolean;
  onGo: () => void; onPreview: () => void; onCancel: () => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.card}>
      <SheetHeader place={place} onClose={onCancel} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Feather name="user" size={16} color={t.text} />
        <Text style={{ color: t.text, fontSize: 24, fontWeight: '800' }}>{walkingMinutes(route.meters)} min</Text>
        <Text style={{ color: t.muted, fontSize: 15 }}>{formatDistance(route.meters)} walk</Text>
      </View>
      <Text style={{ color: t.muted, fontSize: 12.5, marginTop: -6 }}>
        {fromHub
          ? locationOff
            ? 'Turn on Location for Maryville in Settings to start live directions. Showing a preview from Donius University Center. '
            : 'Still finding your location, so this preview starts at Donius University Center. '
          : onCampus ? 'From your location. ' : `From your location, ${formatDistance(route.meters)} away. `}
        {route.kind === 'direct' ? 'Shown as a straight line; follow campus paths.' : `Walking route from ${route.source ?? 'the routing service'}.`}
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Button label={fromHub ? 'Preview walk' : 'Start'} onPress={fromHub ? onPreview : onGo} />
        </View>
        {!fromHub ? (
          <View style={{ flex: 1 }}>
            <Button label="Preview walk" variant="secondary" onPress={onPreview} />
          </View>
        ) : null}
      </View>
      <Pressable onPress={() => Linking.openURL(directionsUrl(place))} accessibilityRole="link">
        <Text style={{ color: t.accentText, fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
          Open in {Platform.OS === 'ios' ? 'Apple Maps' : 'Google Maps'}
        </Text>
      </Pressable>
    </View>
  );
}

function NavFooter({ remaining, arrived, onEnd }: { remaining: number; arrived: boolean; onEnd: () => void }) {
  const t = useTheme();
  return (
    <View style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
      {arrived ? (
        <Text style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '800' }}>You’ve arrived</Text>
      ) : (
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Stat value={arrivalTime(remaining)} label="arrival" />
          <Stat value={String(walkingMinutes(remaining))} label="min" />
          <Stat value={formatDistance(remaining)} label="left" />
        </View>
      )}
      <Pressable onPress={onEnd} accessibilityRole="button" style={[styles.end, { backgroundColor: arrived ? ROUTE_BLUE : '#E5363A' }]}>
        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>{arrived ? 'Done' : 'End'}</Text>
      </Pressable>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 };

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingLeft: 16, gap: 10 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: radius.md, paddingHorizontal: 14, marginRight: 16, ...shadow },
  input: { flex: 1, fontSize: 15, height: '100%' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 34, borderRadius: 17, ...shadow },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, marginRight: 16, ...shadow },
  bannerBig: { color: '#FFFFFF', fontSize: 30, fontWeight: '800' },
  bannerSub: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', opacity: 0.95 },
  bannerNote: { color: '#FFFFFF', fontSize: 12, opacity: 0.75, marginTop: 4 },
  mute: { alignSelf: 'flex-start', padding: 4 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#34C759' },
  previewTag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, ...shadow },
  styleSeg: { flexDirection: 'row', alignSelf: 'flex-start', padding: 3, gap: 2, borderRadius: 12, ...shadow },
  styleBtn: { paddingHorizontal: 12, height: 30, borderRadius: 9, justifyContent: 'center' },
  controls: { position: 'absolute', right: 12, borderRadius: 12, ...shadow },
  control: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 8 },
  locNote: { position: 'absolute', left: 12, right: 70, fontSize: 12, padding: 8, borderRadius: 10, overflow: 'hidden' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, ...shadow },
  grabber: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: 8, marginBottom: 8 },
  caps: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  card: { paddingHorizontal: 16, paddingBottom: 18, gap: 14 },
  close: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  end: { height: 48, paddingHorizontal: 22, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
