import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { CAMPUS_PLACES, type CampusPlace } from '@/data/campusMap';
import type { LatLng } from './geo';

/**
 * Building positions recorded on campus with the "Place building pins" team tool.
 * They're saved on the phone and applied to the map right away, so the team can
 * check each pin as they go. When the walk is done, export them and paste them
 * into src/data/campusMap.ts so every student gets them.
 */
export type RecordedPin = LatLng & { accuracy: number; recordedAt: string };

type PinState = {
  recorded: Record<string, RecordedPin>;
  /** Campus places with recorded positions applied. */
  places: CampusPlace[];
  record: (id: string, pin: RecordedPin) => void;
  clear: (id: string) => void;
  clearAll: () => void;
};

const KEY = 'maryville.recordedPins.v1';
const PinContext = createContext<PinState | null>(null);

export function PinOverridesProvider({ children }: { children: ReactNode }) {
  const [recorded, setRecorded] = useState<Record<string, RecordedPin>>({});

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setRecorded(JSON.parse(raw)))
      .catch(() => {});
  }, []);

  const save = useCallback((next: Record<string, RecordedPin>) => {
    setRecorded(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const record = useCallback((id: string, pin: RecordedPin) => save({ ...recorded, [id]: pin }), [recorded, save]);
  const clear = useCallback(
    (id: string) => {
      const next = { ...recorded };
      delete next[id];
      save(next);
    },
    [recorded, save],
  );
  const clearAll = useCallback(() => save({}), [save]);

  const places = useMemo(
    () =>
      CAMPUS_PLACES.map((p) =>
        recorded[p.id] ? { ...p, position: { latitude: recorded[p.id].latitude, longitude: recorded[p.id].longitude } } : p,
      ),
    [recorded],
  );

  const value = useMemo(() => ({ recorded, places, record, clear, clearAll }), [recorded, places, record, clear, clearAll]);
  return <PinContext.Provider value={value}>{children}</PinContext.Provider>;
}

export function usePins(): PinState {
  const ctx = useContext(PinContext);
  if (!ctx) throw new Error('usePins must be used inside <PinOverridesProvider>');
  return ctx;
}

/** Text to paste into src/data/campusMap.ts: one line per recorded building. */
export function exportPins(recorded: Record<string, RecordedPin>): string {
  const lines = CAMPUS_PLACES.filter((p) => recorded[p.id]).map((p) => {
    const r = recorded[p.id];
    return `  // ${p.no ? `${p.no}. ` : ''}${p.name}: recorded ${r.recordedAt.slice(0, 10)}, ±${Math.round(r.accuracy)} m\n  '${p.id}': { latitude: ${r.latitude.toFixed(7)}, longitude: ${r.longitude.toFixed(7)} },`;
  });
  return [
    '// Recorded on campus with the "Place building pins" tool.',
    '// Paste inside RECORDED_POSITIONS = { … } in src/data/campusMap.ts.',
    ...lines,
  ].join('\n');
}
