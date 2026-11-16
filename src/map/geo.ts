/** Small geography helpers for walking navigation. Distances are in meters. */

export type LatLng = { latitude: number; longitude: number };

const R = 6371000; // Earth radius in meters
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function distance(a: LatLng, b: LatLng): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Compass bearing from a to b, 0 = north, 90 = east. */
export function bearing(a: LatLng, b: LatLng): number {
  const y = Math.sin(rad(b.longitude - a.longitude)) * Math.cos(rad(b.latitude));
  const x =
    Math.cos(rad(a.latitude)) * Math.sin(rad(b.latitude)) -
    Math.sin(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.cos(rad(b.longitude - a.longitude));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

export function pathLength(path: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += distance(path[i - 1], path[i]);
  return total;
}

/** The point `meters` along a path, and the direction of travel there. */
export function pointAlong(path: LatLng[], meters: number): { point: LatLng; heading: number } {
  let left = Math.max(0, meters);
  for (let i = 1; i < path.length; i++) {
    const seg = distance(path[i - 1], path[i]);
    if (left <= seg || i === path.length - 1) {
      const f = seg === 0 ? 1 : Math.min(1, left / seg);
      const a = path[i - 1];
      const b = path[i];
      return {
        point: { latitude: a.latitude + (b.latitude - a.latitude) * f, longitude: a.longitude + (b.longitude - a.longitude) * f },
        heading: bearing(a, b),
      };
    }
    left -= seg;
  }
  return { point: path[path.length - 1], heading: 0 };
}

/** Average walking speed, about 3 mph. */
export const WALKING_SPEED = 1.35; // m/s

export function walkingMinutes(meters: number): number {
  return Math.max(1, Math.round(meters / WALKING_SPEED / 60));
}

/** US-style distance: feet when close, miles when farther. */
export function formatDistance(meters: number): string {
  const feet = meters * 3.28084;
  if (feet < 1000) return `${Math.max(10, Math.round(feet / 10) * 10)} ft`;
  return `${(meters / 1609.34).toFixed(1)} mi`;
}

const DIRECTIONS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export function compassWord(b: number): string {
  return DIRECTIONS[Math.round(b / 45) % 8];
}

export function arrivalTime(meters: number, from = new Date()): string {
  const t = new Date(from.getTime() + (meters / WALKING_SPEED) * 1000);
  return t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** Meters left to walk: from the student's position to the closest point on the path, then along it. */
export function remainingAlong(path: LatLng[], at: LatLng): number {
  if (path.length < 2) return path.length ? distance(at, path[0]) : 0;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < path.length; i++) {
    const d = distance(at, path[i]);
    if (d < bestD) { bestD = d; best = i; }
  }
  // If the closest vertex is the start, measure straight to the next point instead.
  const next = best === 0 ? 1 : best;
  let rest = distance(at, path[next]);
  for (let i = next + 1; i < path.length; i++) rest += distance(path[i - 1], path[i]);
  return rest;
}

/** The next point to walk toward: the path point after the one the student is closest to. */
export function nextPointAlong(path: LatLng[], at: LatLng): LatLng {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < path.length; i++) {
    const d = distance(at, path[i]);
    if (d < bestD) { bestD = d; best = i; }
  }
  return path[Math.min(best + 1, path.length - 1)];
}

/** Shortest distance in meters from a point to a path (checks every segment, not just the corners). */
export function distanceToPath(path: LatLng[], p: LatLng): number {
  if (path.length === 1) return distance(path[0], p);
  const k = Math.cos((p.latitude * Math.PI) / 180);
  const toXY = (q: LatLng) => ({ x: q.longitude * k * 111320, y: q.latitude * 111320 });
  const P = toXY(p);
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const A = toXY(path[i - 1]);
    const B = toXY(path[i]);
    const dx = B.x - A.x, dy = B.y - A.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((P.x - A.x) * dx + (P.y - A.y) * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(P.x - (A.x + t * dx), P.y - (A.y + t * dy)));
  }
  return best;
}

/** The part of the route still ahead: from the student's position onward, like Apple Maps' shrinking line. */
export function pathAhead(path: LatLng[], at: LatLng): LatLng[] {
  if (path.length < 2) return [at, ...path];
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < path.length; i++) {
    const d = distance(at, path[i]);
    if (d < bestD) { bestD = d; best = i; }
  }
  return [at, ...path.slice(Math.min(best + 1, path.length - 1))];
}
