import { config } from '@/config';
import { appleWalkingRoute } from '../../modules/walking-directions';
import { distance, pathLength, type LatLng } from './geo';

export type RouteStep = {
  /** e.g. "Turn left onto Maryville University Dr" */
  instruction: string;
  /** Index in `path` where this step starts. */
  startIndex: number;
};

export type WalkingRoute = {
  path: LatLng[];
  meters: number;
  /** 'walkways' = follows real sidewalks and paths; 'direct' = straight line. */
  kind: 'walkways' | 'direct';
  /** Who made the route, shown in small print. */
  source: 'Apple Maps' | 'Google Maps' | 'Routing service' | null;
  steps: RouteStep[];
};

type RawStep = { instruction: string; latitude: number; longitude: number };

/**
 * Gets a walking route, trying in order:
 *  1. Apple Maps walking directions on iPhone (free, no key; modules/walking-directions)
 *  2. The routing service at EXPO_PUBLIC_ROUTES_URL (e.g. Google Routes via the Saints API, for Android)
 *  3. A straight line, which the app labels so students know to follow campus paths.
 */
export async function getWalkingRoute(from: LatLng, to: LatLng): Promise<WalkingRoute> {
  // 1. Apple Maps
  try {
    const apple = await appleWalkingRoute(from, to);
    if (apple && apple.coordinates.length >= 2) {
      return build(apple.coordinates, apple.steps, 'Apple Maps');
    }
  } catch {
    // no route from Apple; try the next option
  }

  // 2. Routing service
  if (config.routesUrl) {
    try {
      const q = `from=${from.latitude},${from.longitude}&to=${to.latitude},${to.longitude}`;
      const res = await fetch(`${config.routesUrl}${config.routesUrl.includes('?') ? '&' : '?'}${q}`);
      if (res.ok) {
        const body = (await res.json()) as { coordinates?: [number, number][]; steps?: RawStep[]; source?: string };
        if (body.coordinates && body.coordinates.length >= 2) {
          return build(body.coordinates, body.steps ?? [], body.source === 'Google Maps' ? 'Google Maps' : 'Routing service');
        }
      }
    } catch {
      // fall through to a straight line
    }
  }

  // 3. Straight line
  return { path: [from, to], meters: distance(from, to), kind: 'direct', source: null, steps: [] };
}

function build(coords: [number, number][], rawSteps: RawStep[], source: WalkingRoute['source']): WalkingRoute {
  const path = coords.map(([latitude, longitude]) => ({ latitude, longitude }));
  const steps = rawSteps.map((s) => ({ instruction: s.instruction, startIndex: closestIndex(path, s) }));
  return { path, meters: pathLength(path), kind: 'walkways', source, steps };
}

export function closestIndex(path: LatLng[], p: LatLng): number {
  let best = 0;
  let bestD = Infinity;
  path.forEach((q, i) => {
    const d = distance(p, q);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

/** The next instruction ahead of the student, and how far away it is. */
export function upcomingStep(route: WalkingRoute, at: LatLng): { step: RouteStep; meters: number } | null {
  if (!route.steps.length) return null;
  const here = closestIndex(route.path, at);
  const step = route.steps.find((s) => s.startIndex > here);
  if (!step) return null;
  let meters = distance(at, route.path[Math.min(here + 1, route.path.length - 1)]);
  for (let i = here + 2; i <= step.startIndex; i++) meters += distance(route.path[i - 1], route.path[i]);
  return { step, meters };
}

/** Arrow for an instruction, like the turn arrows in Apple Maps. */
export function turnIcon(instruction: string): 'corner-up-left' | 'corner-up-right' | 'arrow-up' | 'flag' {
  const s = instruction.toLowerCase();
  if (s.includes('destination') || s.includes('arrive')) return 'flag';
  if (s.includes('left')) return 'corner-up-left';
  if (s.includes('right')) return 'corner-up-right';
  return 'arrow-up';
}
