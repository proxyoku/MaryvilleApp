import { useEffect, useState } from 'react';

import { pathLength, pointAlong, WALKING_SPEED, type LatLng } from './geo';

/**
 * "Preview walk": moves a pretend student along a route at walking speed
 * (sped up so a demo doesn't take minutes). Used in demo mode and when
 * you're not on campus, so you can see navigation work anywhere.
 */
export function useSimulatedWalk(path: LatLng[] | null, running: boolean, speedUp = 6) {
  const [traveled, setTraveled] = useState(0);
  const [lastPath, setLastPath] = useState(path);

  // Restart when a new route comes in.
  if (path !== lastPath) {
    setLastPath(path);
    setTraveled(0);
  }

  useEffect(() => {
    if (!running || !path) return;
    const total = pathLength(path);
    const tick = 100; // ms
    const id = setInterval(() => {
      setTraveled((m) => Math.min(total, m + WALKING_SPEED * speedUp * (tick / 1000)));
    }, tick);
    return () => clearInterval(id);
  }, [running, path, speedUp]);

  if (!path) return null;
  const { point, heading } = pointAlong(path, traveled);
  return { coord: point, heading };
}
