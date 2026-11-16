import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { LatLng } from './geo';

export type LiveLocation = {
  coord: LatLng | null;
  /** Direction the phone is facing (compass), or the direction of travel. 0 = north. */
  heading: number | null;
  /** Accuracy radius in meters. */
  accuracy: number | null;
  permission: 'unknown' | 'granted' | 'denied';
};

/**
 * Follows the student's position and compass heading while the map is open,
 * like the blue dot in Apple Maps. Only runs in the foreground.
 */
export function useLiveLocation(): LiveLocation {
  const [state, setState] = useState<LiveLocation>({ coord: null, heading: null, accuracy: null, permission: 'unknown' });

  useEffect(() => {
    let cancelled = false;
    const subs: Location.LocationSubscription[] = [];

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (status !== 'granted') {
          setState((s) => ({ ...s, permission: 'denied' }));
          return;
        }
        setState((s) => ({ ...s, permission: 'granted' }));

        subs.push(
          await Location.watchPositionAsync(
            { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 1, timeInterval: 1000 },
            (loc) =>
              setState((s) => ({
                ...s,
                coord: { latitude: loc.coords.latitude, longitude: loc.coords.longitude },
                accuracy: loc.coords.accuracy,
                // Use direction of travel while walking if the compass isn't available.
                heading: s.heading ?? (loc.coords.heading != null && loc.coords.heading >= 0 ? loc.coords.heading : null),
              })),
          ),
        );

        // The compass isn't available in web browsers.
        if (Platform.OS !== 'web') {
          subs.push(
            await Location.watchHeadingAsync((h) => {
              const value = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
              setState((s) => ({ ...s, heading: value }));
            }),
          );
        }
      } catch {
        if (!cancelled) setState((s) => ({ ...s, permission: s.permission === 'unknown' ? 'denied' : s.permission }));
      }
    })();

    return () => {
      cancelled = true;
      subs.forEach((s) => s.remove());
    };
  }, []);

  return state;
}
