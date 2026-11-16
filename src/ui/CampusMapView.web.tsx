import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Polyline } from 'react-native-svg';

import { CAMPUS_REGION, CATEGORY_STYLE, DRAWN_MAP, toDrawn } from '@/data/campusMap';
import type { LatLng } from '@/map/geo';
import { ROUTE_BLUE, type CampusMapViewProps } from './mapShared';
import { useTheme } from './theme';

/**
 * Browser preview of the campus map, used only with `npx expo start --web`.
 * react-native-maps doesn't run on the web, so this draws the same pins, route
 * and walking dot on a plain background at their real relative positions.
 * The phone apps show all of this on Apple Maps / Google Maps.
 */
export function CampusMapView({ places, selectedId, onSelect, user, route, navigating, padding, mapStyle }: CampusMapViewProps) {
  const t = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Area to show: the route (zoomed in) while it's on screen, otherwise all of campus.
  const pts: LatLng[] = route
    ? [...route.path, ...(user ? [user.coord] : [])]
    : places.flatMap((p) => (p.position ? [p.position] : []));
  const base = pts.length
    ? pts
    : [{ latitude: CAMPUS_REGION.latitude, longitude: CAMPUS_REGION.longitude }];
  let minLat = Math.min(...base.map((p) => p.latitude));
  let maxLat = Math.max(...base.map((p) => p.latitude));
  let minLng = Math.min(...base.map((p) => p.longitude));
  let maxLng = Math.max(...base.map((p) => p.longitude));
  const padDeg = 0.0006;
  minLat -= padDeg; maxLat += padDeg; minLng -= padDeg; maxLng += padDeg;

  const k = Math.cos((CAMPUS_REGION.latitude * Math.PI) / 180); // shrink longitude to keep shapes true
  const areaTop = padding.top + 16;
  const areaH = Math.max(1, size.h - areaTop - padding.bottom - 24);
  const areaW = Math.max(1, size.w - 48);
  const scale = Math.min(areaW / ((maxLng - minLng) * k), areaH / (maxLat - minLat));
  const cx = (minLng + maxLng) / 2;
  const cy = (minLat + maxLat) / 2;
  // Official campus map: draw the published map and place everything on it.
  const campus = mapStyle === 'campus';
  const s = Math.min((size.w - 16) / DRAWN_MAP.width, areaH / DRAWN_MAP.height);
  const ox = (size.w - DRAWN_MAP.width * s) / 2;
  const oy = areaTop + (areaH - DRAWN_MAP.height * s) / 2;
  const onDrawing = (d: { x: number; y: number }) => ({ x: ox + d.x * s, y: oy + d.y * s });

  const project = (p: LatLng) =>
    campus
      ? onDrawing(toDrawn(p))
      : { x: size.w / 2 + (p.longitude - cx) * k * scale, y: areaTop + areaH / 2 - (p.latitude - cy) * scale };
  const metersToPx = campus ? s / 1.07 : scale / 111320; // the drawing is about 1.07 m per pixel
  // The drawing is turned from true north, so compass headings are turned to match it.
  const headingOnScreen = (h: number) => (campus ? h - DRAWN_MAP.uprightHeading : h);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: campus ? '#E9E9EA' : t.tile.green, overflow: 'hidden' }]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => !navigating && onSelect(null)} accessible={false} />
      {campus && size.w > 0 ? (
        <Image source={require('../../assets/campus-map.png')} accessibilityLabel="Maryville University campus map"
          style={{ position: 'absolute', left: ox, top: oy, width: DRAWN_MAP.width * s, height: DRAWN_MAP.height * s }} />
      ) : null}
      {size.w > 0 ? (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
          {route ? (
            <G>
              <Polyline points={route.path.map((p) => { const q = project(p); return `${q.x},${q.y}`; }).join(' ')}
                fill="none" stroke="#0A5BD3" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={route.kind === 'direct' ? '1 14' : undefined} />
              <Polyline points={route.path.map((p) => { const q = project(p); return `${q.x},${q.y}`; }).join(' ')}
                fill="none" stroke={ROUTE_BLUE} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={route.kind === 'direct' ? '1 14' : undefined} />
            </G>
          ) : null}
          {user && user.accuracy && user.accuracy > 8 ? (() => {
            const q = project(user.coord);
            return <Circle cx={q.x} cy={q.y} r={user.accuracy * metersToPx} fill="rgba(10,132,255,0.12)" />;
          })() : null}
        </Svg>
      ) : null}

      {size.w > 0
        ? places.map((p) => {
            if (!p.position) return null;
            if (navigating && p.id !== selectedId) return null;
            const on = p.id === selectedId;
            if (campus && p.drawn) {
              // The drawing already shows the number; add a tap target, plus a ring and name when selected.
              const q = onDrawing(p.drawn);
              return (
                <Pressable key={p.id} onPress={() => onSelect(p.id)} accessibilityRole="button" accessibilityLabel={p.name}
                  style={{ position: 'absolute', left: q.x - 70, top: q.y - 16, width: 140, alignItems: 'center', zIndex: on ? 3 : 2 }}
                  pointerEvents="box-none">
                  <Pressable onPress={() => onSelect(p.id)} style={[styles.hit, on && styles.hitOn]} accessible={false} />
                  {on ? <Text style={styles.chip} numberOfLines={2}>{p.name}</Text> : null}
                </Pressable>
              );
            }
            const q = project(p.position);
            if (q.x < -20 || q.y < -20 || q.x > size.w + 20 || q.y > size.h + 20) return null;
            const st = CATEGORY_STYLE[p.category];
            const d = on ? 42 : 30;
            return (
              <Pressable key={p.id} onPress={() => onSelect(p.id)} accessibilityRole="button" accessibilityLabel={p.name}
                style={{ position: 'absolute', left: q.x - 65, top: q.y - d / 2, width: 130, alignItems: 'center', zIndex: on ? 3 : 2 }}>
                <View style={[styles.pin, { width: d, height: d, borderRadius: d / 2, backgroundColor: st.color, borderWidth: on ? 3 : 2 }]}>
                  <Feather name={st.icon} size={on ? 18 : 14} color="#FFFFFF" />
                </View>
                {on || navigating ? <Text style={[styles.label, { color: t.text }]} numberOfLines={2}>{p.name}</Text> : null}
              </Pressable>
            );
          })
        : null}

      {user && size.w > 0 ? (() => {
        const q = project(user.coord);
        return (
          <View pointerEvents="none" style={[styles.userWrap, { left: q.x - 36, top: q.y - 36 }]}>
            {user.heading != null ? (
              <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${headingOnScreen(user.heading)}deg` }] }]}>
                <Svg width={72} height={72} viewBox="0 0 72 72">
                  <Path d="M36 36 L20 6 A34 34 0 0 1 52 6 Z" fill="rgba(10,132,255,0.35)" />
                </Svg>
              </View>
            ) : null}
            <View style={styles.userRing}><View style={styles.userDot} /></View>
          </View>
        );
      })() : null}

      <Text style={[styles.note, { color: t.muted, bottom: padding.bottom + 6 }]}>
        {campus ? 'Official Maryville campus map. On phones it sits on Apple or Google Maps, so you can zoom and see your location.' : 'Browser preview. The phone app shows this on Apple or Google Maps.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { position: 'absolute', left: 12, right: 12, fontSize: 11 },
  pin: { alignItems: 'center', justifyContent: 'center', borderColor: '#FFFFFF' },
  label: { marginTop: 3, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  hit: { width: 32, height: 32, borderRadius: 16 },
  hitOn: { borderWidth: 4, borderColor: '#0A84FF', backgroundColor: 'rgba(10,132,255,0.18)' },
  chip: { marginTop: 4, fontSize: 12, fontWeight: '800', textAlign: 'center', color: '#17161A', backgroundColor: '#FFFFFF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.25)' },
  userWrap: { position: 'absolute', width: 72, height: 72, alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  userRing: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' },
  userDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: ROUTE_BLUE },
});
