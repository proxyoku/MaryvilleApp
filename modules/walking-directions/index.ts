import { requireOptionalNativeModule } from 'expo';

export type NativeWalkingRoute = {
  coordinates: [number, number][];
  distance: number; // meters
  expectedTravelTime: number; // seconds
  steps: { instruction: string; distance: number; latitude: number; longitude: number }[];
};

type WalkingDirectionsModule = {
  walkingRoute(fromLat: number, fromLng: number, toLat: number, toLng: number): Promise<NativeWalkingRoute>;
};

// Only present in iPhone development/store builds (not Expo Go, Android or web).
const native = requireOptionalNativeModule<WalkingDirectionsModule>('WalkingDirections');

export const appleWalkingDirectionsAvailable = native != null;

export function appleWalkingRoute(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): Promise<NativeWalkingRoute> | null {
  return native ? native.walkingRoute(from.latitude, from.longitude, to.latitude, to.longitude) : null;
}
