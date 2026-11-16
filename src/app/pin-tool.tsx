import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { CAMPUS_PLACES, CATEGORY_STYLE, type CampusPlace } from '@/data/campusMap';
import { distance } from '@/map/geo';
import { exportPins, usePins, type RecordedPin } from '@/map/PinOverrides';
import { useLiveLocation } from '@/map/useLiveLocation';
import { Button, Card, ListGroup, Row } from '@/ui/components';
import { radius, useTheme } from '@/ui/theme';

const SAMPLE_SECONDS = 8;
const GOOD_ACCURACY = 10; // meters
const OK_ACCURACY = 20;

/**
 * Team tool: walk campus and record each building's real position.
 * Stand at the building's main entrance, pick it, tap Record. The phone
 * collects GPS readings for a few seconds and averages them (more accurate
 * than one reading). The pin shows on the Map tab right away.
 */
export default function PinTool() {
  const t = useTheme();
  const router = useRouter();
  const live = useLiveLocation();
  const { recorded, record, clear, clearAll } = usePins();
  const [selectedId, setSelectedId] = useState<string | null>(CAMPUS_PLACES.find((p) => !p.position)?.id ?? null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const cancelled = useRef(false);

  const selected = CAMPUS_PLACES.find((p) => p.id === selectedId) ?? null;
  const done = CAMPUS_PLACES.filter((p) => recorded[p.id]).length;
  const acc = live.accuracy;
  const accTone = acc == null ? t.muted : acc <= GOOD_ACCURACY ? t.ok : acc <= OK_ACCURACY ? t.warn : '#E5363A';

  async function startRecording(place: CampusPlace) {
    setMessage(null);
    setProgress(0);
    cancelled.current = false;
    const samples: { latitude: number; longitude: number; accuracy: number }[] = [];
    // Start from the current fix, and ask for fresh readings directly as well as by watching:
    // a phone held still may send few or no watch updates.
    if (live.coord && live.accuracy != null) samples.push({ ...live.coord, accuracy: live.accuracy });
    const takeReading = () =>
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation })
        .then((loc) => {
          if (loc.coords.accuracy != null) {
            samples.push({ latitude: loc.coords.latitude, longitude: loc.coords.longitude, accuracy: loc.coords.accuracy });
          }
        })
        .catch(() => {});
    takeReading();
    const sub = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 500, distanceInterval: 0 },
      (loc) => {
        if (loc.coords.accuracy != null) {
          samples.push({ latitude: loc.coords.latitude, longitude: loc.coords.longitude, accuracy: loc.coords.accuracy });
        }
      },
    );
    for (let i = 1; i <= SAMPLE_SECONDS * 4 && !cancelled.current; i++) {
      await new Promise((r) => setTimeout(r, 250));
      if (i % 8 === 0) takeReading(); // every 2 seconds
      setProgress(i / (SAMPLE_SECONDS * 4));
    }
    sub.remove();
    setProgress(null);
    if (cancelled.current) return;

    if (samples.length === 0) {
      setMessage('No GPS readings came in. Step outside, away from the building, and try again.');
      return;
    }
    // Weighted average: more accurate readings count more.
    let wSum = 0, lat = 0, lng = 0;
    for (const s of samples) {
      const w = 1 / Math.max(1, s.accuracy) ** 2;
      wSum += w; lat += s.latitude * w; lng += s.longitude * w;
    }
    const best = Math.min(...samples.map((s) => s.accuracy));
    const pin: RecordedPin = { latitude: lat / wSum, longitude: lng / wSum, accuracy: best, recordedAt: new Date().toISOString() };
    record(place.id, pin);

    const moved = place.position ? Math.round(distance(place.position, pin)) : null;
    setMessage(
      `${place.name} recorded (±${Math.round(best)} m${moved != null ? `, ${moved} m from the old pin` : ''}).` +
        (best > OK_ACCURACY ? ' GPS was weak; record again in an open spot if you can.' : ''),
    );
    const next = CAMPUS_PLACES.find((p) => p.id !== place.id && !recorded[p.id] && !p.position);
    if (next) setSelectedId(next.id);
  }

  async function share() {
    try {
      await Share.share({ message: exportPins(recorded) });
    } catch {
      setMessage('Couldn’t open the share sheet. Copy the text below instead.');
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
      <Card style={{ gap: 8 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>How to place pins</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
          Stand outside at the building’s main entrance, under open sky. Pick the building below and tap Record. Hold still for {SAMPLE_SECONDS} seconds. The pin appears on the Map tab right away.
        </Text>
      </Card>

      {/* GPS status */}
      <View style={[styles.gps, { backgroundColor: t.surface }]}>
        <View style={[styles.gpsDot, { backgroundColor: accTone }]} />
        <Text style={{ color: t.text, fontWeight: '700', flex: 1 }}>
          {live.permission === 'denied'
            ? 'Location is off. Turn it on for Maryville in Settings.'
            : acc == null
              ? 'Waiting for GPS…'
              : `GPS accuracy ±${Math.round(acc)} m${acc <= GOOD_ACCURACY ? ' · good' : acc <= OK_ACCURACY ? ' · okay' : ' · weak'}`}
        </Text>
        <Text style={{ color: t.muted, fontSize: 12 }}>{done}/{CAMPUS_PLACES.length} done</Text>
      </View>

      {/* Record */}
      {selected ? (
        <Card style={{ gap: 12 }}>
          <Text style={{ color: t.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' }}>Recording</Text>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 18 }}>
            {selected.no ? `${selected.no}. ` : ''}{selected.name}
          </Text>
          {progress != null ? (
            <>
              <View style={[styles.bar, { backgroundColor: t.chip }]}>
                <View style={[styles.barFill, { width: `${Math.round(progress * 100)}%`, backgroundColor: t.red }]} />
              </View>
              <Button label="Cancel" variant="secondary" onPress={() => { cancelled.current = true; }} />
            </>
          ) : (
            <Button label={recorded[selected.id] ? 'Record again' : 'Record position here'} onPress={() => startRecording(selected)}
              disabled={live.permission !== 'granted'} />
          )}
        </Card>
      ) : null}
      {message ? <Text style={{ color: t.text, fontSize: 13, lineHeight: 19 }}>{message}</Text> : null}

      {/* Buildings */}
      <ListGroup>
        {CAMPUS_PLACES.map((p, i) => {
          const r = recorded[p.id];
          const status = r ? `Recorded ±${Math.round(r.accuracy)} m` : p.position ? 'Approximate pin' : 'No pin yet';
          return (
            <Row key={p.id} first={i === 0} title={`${p.no ? `${p.no}. ` : ''}${p.name}`} detail={status}
              onPress={() => setSelectedId(p.id)}
              left={
                <View style={[styles.badge, { backgroundColor: CATEGORY_STYLE[p.category].color, opacity: r ? 1 : 0.45 }]}>
                  <Feather name={r ? 'check' : CATEGORY_STYLE[p.category].icon} size={15} color="#FFFFFF" />
                </View>
              }
              right={
                r ? (
                  <Pressable onPress={() => clear(p.id)} hitSlop={8} accessibilityLabel={`Remove recorded pin for ${p.name}`}>
                    <Text style={{ color: t.muted, fontSize: 12 }}>Undo</Text>
                  </Pressable>
                ) : p.id === selectedId ? (
                  <Feather name="chevron-right" size={18} color={t.accentText} />
                ) : undefined
              } />
          );
        })}
      </ListGroup>

      {/* Export */}
      <Card style={{ gap: 12 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Send to the code</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
          Share the recorded positions (Messages, Mail, Notes, AirDrop) and paste them into src/data/campusMap.ts so every student gets them.
        </Text>
        <Button label={`Share ${done} recorded ${done === 1 ? 'pin' : 'pins'}`} onPress={share} disabled={done === 0} />
        {done > 0 ? (
          <Text selectable style={[styles.code, { color: t.text, backgroundColor: t.chip }]}>{exportPins(recorded)}</Text>
        ) : null}
        <Button label="See pins on the map" variant="secondary" onPress={() => router.navigate('/map')} />
        {done > 0 ? (
          confirmReset ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Button label="Keep them" variant="secondary" onPress={() => setConfirmReset(false)} /></View>
              <View style={{ flex: 1 }}><Button label="Delete all" onPress={() => { clearAll(); setConfirmReset(false); }} /></View>
            </View>
          ) : (
            <Pressable onPress={() => setConfirmReset(true)} accessibilityRole="button">
              <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>Delete all recorded pins on this phone</Text>
            </Pressable>
          )
        ) : null}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  gps: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.lg },
  gpsDot: { width: 12, height: 12, borderRadius: 6 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  badge: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  code: { fontFamily: 'monospace', fontSize: 11, padding: 10, borderRadius: radius.sm, lineHeight: 16 },
});
