import type { CampusPlace } from '@/data/campusMap';
import type { LatLng } from '@/map/geo';

/** Shared by the phone map (CampusMapView.tsx) and the browser preview (CampusMapView.web.tsx). */
/**
 * 'campus' = Maryville's official campus map drawing laid over the map (default);
 * 'satellite' = aerial photos of the real buildings; 'standard' = Apple / Google's drawn map.
 */
export type MapStyle = 'campus' | 'satellite' | 'standard';

export type CampusMapViewProps = {
  places: CampusPlace[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** The student's dot (live or preview walk). */
  user: { coord: LatLng; heading: number | null; accuracy?: number | null } | null;
  route: { path: LatLng[]; kind: 'walkways' | 'direct' } | null;
  /** Keep the camera on the student, turned to face where they're heading (navigation). */
  follow: boolean;
  navigating: boolean;
  threeD: boolean;
  mapStyle: MapStyle;
  /** Called when the student drags the map, so the screen can stop following and show "Recenter". */
  onUserPan: () => void;
  /** Space covered by panels at the top and bottom of the screen. */
  padding: { top: number; bottom: number };
};

/** Apple Maps' walking-route blue. */
export const ROUTE_BLUE = '#0A84FF';
