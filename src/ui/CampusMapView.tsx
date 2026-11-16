import { Feather } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, useColorScheme, View } from 'react-native';
import MapView, { Circle, Marker, Overlay, Polyline } from 'react-native-maps';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { CAMPUS_REGION, CATEGORY_STYLE, DRAWN_MAP, fromDrawn } from '@/data/campusMap';
import { ROUTE_BLUE, type CampusMapViewProps } from './mapShared';

export { ROUTE_BLUE, type CampusMapViewProps, type MapStyle } from './mapShared';

/**
 * The live campus map on iPhone (Apple Maps) and Android (Google Maps), with
 * 3D buildings, landmarks, a blue location dot with heading beam, and a walking
 * route. A browser preview lives in CampusMapView.web.tsx.
 */
export function CampusMapView(props: CampusMapViewProps) {
  const { places, selectedId, onSelect, user, route, follow, navigating, threeD, mapStyle, onUserPan, padding } = props;
  const scheme = useColorScheme();
  const map = useRef<MapView>(null);
  const [cameraHeading, setCameraHeading] = useState(0);

  // Follow the student like Apple Maps' navigation camera.
  useEffect(() => {
    if (!follow || !user) return;
    map.current?.animateCamera(
      {
        center: user.coord,
        heading: navigating && user.heading != null ? user.heading : cameraHeading,
        pitch: threeD ? (navigating ? 60 : 45) : 0,
        altitude: navigating ? 180 : 450,
        zoom: navigating ? 19 : 17.5,
      },
      { duration: 600 },
    );
    // cameraHeading is read but shouldn't retrigger the camera move
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [follow, user?.coord.latitude, user?.coord.longitude, user?.heading, navigating, threeD]);

  // Show the whole route when it first appears.
  useEffect(() => {
    if (route && !follow && !navigating) {
      map.current?.fitToCoordinates(route.path, {
        edgePadding: { top: padding.top + 60, bottom: padding.bottom + 40, left: 60, right: 60 },
        animated: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  // Fly to a selected building (when not following the student).
  useEffect(() => {
    const p = places.find((x) => x.id === selectedId)?.position;
    if (p && !follow && !route) {
      map.current?.animateCamera({ center: p, pitch: threeD ? 45 : 0, altitude: 400, zoom: 18 }, { duration: 450 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // On the official campus map, turn the map so the drawing reads the way it's printed.
  useEffect(() => {
    if (follow) return;
    map.current?.animateCamera({ heading: mapStyle === 'campus' ? DRAWN_MAP.uprightHeading : 0 }, { duration: 400 });
  }, [mapStyle, follow]);

  // Tilt the map when 3D is switched on or off.
  useEffect(() => {
    if (!follow) map.current?.animateCamera({ pitch: threeD ? 45 : 0 }, { duration: 400 });
  }, [threeD, follow]);

  const destinationId = navigating ? selectedId : null;

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={CAMPUS_REGION}
      // Satellite shows the real buildings from above. On iPhone, 3D satellite uses Apple's
      // Flyover photo-3D buildings where Apple has 3D coverage.
      mapType={
        mapStyle === 'satellite'
          ? Platform.OS === 'ios' && threeD ? 'hybridFlyover' : 'hybrid'
          : mapStyle === 'campus' && Platform.OS === 'ios' ? 'mutedStandard' : 'standard'
      }
      userInterfaceStyle={scheme === 'dark' ? 'dark' : 'light'}
      showsUserLocation={false} // we draw our own dot so the preview walk looks the same
      showsBuildings={mapStyle !== 'campus'}
      showsPointsOfInterests={mapStyle !== 'campus'}
      showsCompass
      showsScale
      pitchEnabled
      rotateEnabled
      mapPadding={{ top: padding.top, bottom: padding.bottom, left: 0, right: 0 }}
      onPanDrag={onUserPan}
      onRegionChangeComplete={() => {
        map.current?.getCamera().then((c) => setCameraHeading(c.heading ?? 0)).catch(() => {});
      }}
      onPress={(e) => {
        if (e.nativeEvent.action !== 'marker-press' && !navigating) onSelect(null);
      }}
    >
      {mapStyle === 'campus' ? (
        <Overlay
          image={require('../../assets/campus-map-overlay.png')}
          bounds={[
            [DRAWN_MAP.overlayBounds.north, DRAWN_MAP.overlayBounds.east],
            [DRAWN_MAP.overlayBounds.south, DRAWN_MAP.overlayBounds.west],
          ]}
        />
      ) : null}

      {route ? (
        <>
          <Polyline coordinates={route.path} strokeColor="#0A5BD3" strokeWidth={11} lineCap="round" lineJoin="round" zIndex={1}
            lineDashPattern={route.kind === 'direct' ? [1, 14] : undefined} />
          <Polyline coordinates={route.path} strokeColor={ROUTE_BLUE} strokeWidth={7} lineCap="round" lineJoin="round" zIndex={2}
            lineDashPattern={route.kind === 'direct' ? [1, 14] : undefined} />
        </>
      ) : null}

      {places.map((p) => {
        if (!p.position) return null;
        const on = p.id === selectedId;
        if (navigating && p.id !== destinationId) return null; // keep the map clean while walking
        if (mapStyle === 'campus' && p.drawn) {
          // The drawing already shows each building's number: add a tap target on it,
          // and a highlight ring + name when selected.
          return (
            <Marker key={`${p.id}-${on}`} coordinate={fromDrawn(p.drawn)} onPress={() => onSelect(p.id)} tracksViewChanges={false}
              anchor={{ x: 0.5, y: 0.25 }} zIndex={on ? 5 : 3}>
              <View style={{ alignItems: 'center', width: 140 }}>
                <View style={[styles.hit, on && styles.hitOn]} />
                {on ? <Text numberOfLines={2} style={[styles.label, styles.labelChip]}>{p.name}</Text> : null}
              </View>
            </Marker>
          );
        }
        const style = CATEGORY_STYLE[p.category];
        return (
          <Marker key={`${p.id}-${on}`} coordinate={p.position} onPress={() => onSelect(p.id)} tracksViewChanges={false}
            anchor={{ x: 0.5, y: 0.3 }} zIndex={on ? 5 : 3}>
            <View style={{ alignItems: 'center' }}>
              <View style={[styles.pin, { backgroundColor: style.color }, on && styles.pinOn]}>
                <Feather name={style.icon} size={on ? 18 : 14} color="#FFFFFF" />
              </View>
              {on || navigating ? (
                <Text numberOfLines={2} style={[styles.label, mapStyle === 'satellite' || scheme === 'dark' ? styles.labelOnPhoto : null]}>{p.name}</Text>
              ) : null}
            </View>
          </Marker>
        );
      })}

      {user ? (
        <>
          {user.accuracy && user.accuracy > 8 ? (
            <Circle center={user.coord} radius={user.accuracy} fillColor="rgba(10,132,255,0.12)" strokeColor="rgba(10,132,255,0.25)" strokeWidth={1} zIndex={6} />
          ) : null}
          <Marker coordinate={user.coord} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges zIndex={10}>
            <UserDot heading={user.heading == null ? null : user.heading - cameraHeading} />
          </Marker>
        </>
      ) : null}
    </MapView>
  );
}

/** Blue dot with a soft beam showing which way the student is facing, like Apple Maps. */
export function UserDot({ heading }: { heading: number | null }) {
  return (
    <View style={styles.userWrap}>
      {heading != null ? (
        <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${heading}deg` }] }]}>
          <Svg width={72} height={72} viewBox="0 0 72 72">
            <Defs>
              <RadialGradient id="beam" cx="36" cy="36" r="34" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor={ROUTE_BLUE} stopOpacity="0.55" />
                <Stop offset="1" stopColor={ROUTE_BLUE} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Path d="M36 36 L18 4 A36 36 0 0 1 54 4 Z" fill="url(#beam)" />
          </Svg>
        </View>
      ) : null}
      <View style={styles.userRing}>
        <View style={styles.userDot} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pin: {
    width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#FFFFFF',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3, shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },
  pinOn: { width: 42, height: 42, borderRadius: 21, borderWidth: 3 },
  hit: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.01)' },
  hitOn: { borderWidth: 4, borderColor: '#0A84FF', backgroundColor: 'rgba(10,132,255,0.18)' },
  labelChip: { backgroundColor: '#FFFFFF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden', textShadowRadius: 0 },
  label: {
    marginTop: 3, maxWidth: 130, fontSize: 12, fontWeight: '700', textAlign: 'center', color: '#1C1C1E',
    textShadowColor: 'rgba(255,255,255,0.9)', textShadowRadius: 3,
  },
  labelOnPhoto: { color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.85)' },
  userWrap: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  userRing: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 5,
  },
  userDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: ROUTE_BLUE },
});
