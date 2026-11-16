import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isServiceId, MAX_SHORTCUTS, PRESETS, type Audience, type ServiceId } from './services';

/**
 * The student's home screen: commuter or on-campus, plus their own shortcut order.
 * Saved on the device. (Later, the Saints API can store it per student so it
 * follows them to a new phone.)
 */
type HomeLayout = {
  audience: Audience;
  shortcuts: ServiceId[];
  ready: boolean;
  setAudience: (a: Audience) => void;
  setShortcuts: (ids: ServiceId[]) => void;
  /** Save both at once (used by the Customize screen). */
  saveLayout: (a: Audience, ids: ServiceId[]) => void;
};

const KEY = 'maryville.homeLayout.v1';
const HomeLayoutContext = createContext<HomeLayout | null>(null);

export function HomeLayoutProvider({ children }: { children: ReactNode }) {
  const [audience, setAudienceState] = useState<Audience>('resident');
  const [shortcuts, setShortcutsState] = useState<ServiceId[]>(PRESETS.resident);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (saved.audience === 'resident' || saved.audience === 'commuter') setAudienceState(saved.audience);
        if (Array.isArray(saved.shortcuts)) {
          const valid = saved.shortcuts.filter(isServiceId).slice(0, MAX_SHORTCUTS);
          setShortcutsState(valid);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const persist = (a: Audience, s: ServiceId[]) =>
    AsyncStorage.setItem(KEY, JSON.stringify({ audience: a, shortcuts: s })).catch(() => {});

  /** Switching commuter / on-campus resets shortcuts to that preset. */
  const setAudience = useCallback((a: Audience) => {
    setAudienceState(a);
    setShortcutsState(PRESETS[a]);
    persist(a, PRESETS[a]);
  }, []);

  const setShortcuts = useCallback(
    (ids: ServiceId[]) => {
      const next = ids.slice(0, MAX_SHORTCUTS);
      setShortcutsState(next);
      persist(audience, next);
    },
    [audience],
  );

  const saveLayout = useCallback((a: Audience, ids: ServiceId[]) => {
    const next = ids.slice(0, MAX_SHORTCUTS);
    setAudienceState(a);
    setShortcutsState(next);
    persist(a, next);
  }, []);

  const value = useMemo(
    () => ({ audience, shortcuts, ready, setAudience, setShortcuts, saveLayout }),
    [audience, shortcuts, ready, setAudience, setShortcuts, saveLayout],
  );
  return <HomeLayoutContext.Provider value={value}>{children}</HomeLayoutContext.Provider>;
}

export function useHomeLayout(): HomeLayout {
  const ctx = useContext(HomeLayoutContext);
  if (!ctx) throw new Error('useHomeLayout must be used inside <HomeLayoutProvider>');
  return ctx;
}
