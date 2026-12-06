import { Platform } from 'react-native';

/**
 * Campus map data: every building on Maryville's official campus map, with
 * map positions where we have them.
 *
 * Building names and numbers: Maryville University Campus Map (June 2025 PDF).
 * Positions: approximate. Ten come from public map listings (Nov 11, 2026); the
 * rest are read off the official campus map drawing, which was matched to GPS
 * using those ten (median error about 8 m, worst 21 m).
 * BEFORE RELEASE: confirm positions with the "Place building pins" team tool
 * (Profile → Place building pins), especially building entrances.
 */

export type Category = 'academic' | 'dining' | 'housing' | 'athletics' | 'services';

/** Pin icon and color for each kind of place, like the category glyphs in Apple Maps. */
export const CATEGORY_STYLE: Record<Category, { icon: 'book' | 'coffee' | 'home' | 'activity' | 'star'; color: string }> = {
  academic: { icon: 'book', color: '#3567D6' },
  dining: { icon: 'coffee', color: '#E08A00' },
  housing: { icon: 'home', color: '#7A4FE0' },
  athletics: { icon: 'activity', color: '#C8102E' },
  services: { icon: 'star', color: '#1F8A4C' },
};

/** Where previews start when the student isn't on campus: the Donius University Center. */
export const CAMPUS_HUB = { latitude: 38.6444437, longitude: -90.5048896 };

export const CATEGORY_LABELS: Record<Category, string> = {
  academic: 'Academic',
  dining: 'Food',
  housing: 'Housing',
  athletics: 'Athletics',
  services: 'Services',
};

export type CampusPlace = {
  /** Number on the official campus map, if it has one. */
  no?: number;
  id: string;
  name: string;
  category: Category;
  /** What students find inside. */
  inside?: string;
  /** Where the building's number sits on the official campus map drawing (pixels in assets/campus-map.png). */
  drawn?: { x: number; y: number };
  position: { latitude: number; longitude: number } | null;
};

/** Center of campus (Maryville University, 650 Maryville University Dr). */
export const CAMPUS_REGION = {
  latitude: 38.6449,
  longitude: -90.5046,
  latitudeDelta: 0.0068,
  longitudeDelta: 0.0068,
};

const at = (latitude: number, longitude: number) => ({ latitude, longitude });

/**
 * The official campus map drawing, matched to real GPS coordinates.
 *  - assets/campus-map.png: the drawing as published (used by the browser preview).
 *  - assets/campus-map-overlay.png: the same drawing turned to face true north and
 *    laid over Apple / Google Maps between `overlayBounds`, so the blue dot,
 *    pins and walking routes line up with it on the phone.
 * The drawing itself is turned about 18° from true north, so the app turns the map
 * by `uprightHeading` to show it the way it's printed.
 */
export const DRAWN_MAP = {
  width: 800,
  height: 862,
  overlayBounds: { north: 38.6502146, south: 38.6400269, east: -90.4973327, west: -90.5099183 },
  uprightHeading: 17.7,
};

// Drawing pixels <-> GPS (affine fit from the ten listed buildings).
const PX_TO_LAT = [-2.813883e-06, -9.207136e-06, 38.650214581];
const PX_TO_LNG = [1.168737e-05, -3.753723e-06, -90.506682612];

/** The GPS position of a spot on the drawing. */
export function fromDrawn(d: { x: number; y: number }): { latitude: number; longitude: number } {
  return {
    latitude: PX_TO_LAT[0] * d.x + PX_TO_LAT[1] * d.y + PX_TO_LAT[2],
    longitude: PX_TO_LNG[0] * d.x + PX_TO_LNG[1] * d.y + PX_TO_LNG[2],
  };
}

/** Where a GPS position falls on the drawing, in drawing pixels. */
export function toDrawn(p: { latitude: number; longitude: number }): { x: number; y: number } {
  const [a, b, c] = PX_TO_LAT;
  const [d, e, f] = PX_TO_LNG;
  const det = a * e - b * d;
  const dLat = p.latitude - c;
  const dLng = p.longitude - f;
  return { x: (e * dLat - b * dLng) / det, y: (a * dLng - d * dLat) / det };
}

const BASE_PLACES: CampusPlace[] = [
  { no: 1, id: 'lombardi', name: 'Lombardi Hall', category: 'academic', drawn: { x: 361, y: 341 }, position: at(38.6460591, -90.5037435) },
  { no: 2, id: 'auditorium', name: 'Auditorium', category: 'academic', drawn: { x: 254, y: 471 }, position: at(38.6451633, -90.5054820) },
  { no: 3, id: 'health', name: 'Health & Wellness Office', category: 'services', inside: 'Student Health', drawn: { x: 215, y: 565 }, position: at(38.6444076, -90.5062907) },
  { no: 4, id: 'donius', name: 'Donius University Center', category: 'dining', inside: 'Louie’s · student life', drawn: { x: 314, y: 533 }, position: at(38.6444437, -90.5048896) },
  { no: 5, id: 'chapel', name: 'Charles M. Huttig Memorial Chapel', category: 'services', inside: 'Campus Ministry', drawn: { x: 365, y: 465 }, position: at(38.6449334, -90.5043965) },
  { no: 6, id: 'buder', name: 'Buder Family Student Commons', category: 'services', drawn: { x: 237, y: 280 }, position: at(38.6469697, -90.5049637) },
  { no: 7, id: 'mcnally', name: 'McNally House', category: 'services', drawn: { x: 91, y: 440 }, position: at(38.6459074, -90.5072707) },
  { no: 8, id: 'simon', name: 'John E. and Adaline Simon Athletic Center', category: 'athletics', inside: 'Gym · arena', drawn: { x: 416, y: 574 }, position: at(38.643701, -90.5039338) },
  { no: 9, id: 'weber', name: 'Weber Field', category: 'athletics', inside: 'Baseball', drawn: { x: 546, y: 577 }, position: at(38.6433657, -90.5024672) },
  { no: 10, id: 'pavilion', name: 'Saints Pavilion', category: 'athletics', drawn: { x: 494, y: 428 }, position: at(38.6448839, -90.5025156) },
  { no: 11, id: 'soccer-practice', name: 'Soccer Practice Field', category: 'athletics', drawn: { x: 512, y: 121 }, position: at(38.6476598, -90.5011529) },
  { no: 12, id: 'athletic-complex', name: 'Athletic Complex', category: 'athletics', drawn: { x: 664, y: 118 }, position: at(38.6472597, -90.4993651) },
  { no: 13, id: 'esports', name: 'Esports Performance Center', category: 'athletics', drawn: { x: 77, y: 482 }, position: at(38.6455601, -90.5075920) },
  { no: 14, id: 'library', name: 'Library', category: 'academic', inside: 'Starbucks · Counseling', drawn: { x: 224, y: 527 }, position: at(38.6447073, -90.5060905) },
  { no: 15, id: 'ab-hall', name: 'Anheuser-Busch Hall', category: 'academic', drawn: { x: 274, y: 413 }, position: at(38.6456032, -90.5049808) },
  { no: 16, id: 'reid', name: 'Reid Hall', category: 'academic', drawn: { x: 308, y: 385 }, position: at(38.6458032, -90.5045281) },
  { no: 17, id: 'kernaghan', name: 'Kernaghan Hall', category: 'academic', drawn: { x: 303, y: 441 }, position: at(38.6453016, -90.5047967) },
  { no: 18, id: 'dva', name: 'Design & Visual Art Building', category: 'academic', drawn: { x: 140, y: 530 }, position: at(38.6450158, -90.5070295) },
  { no: 19, id: 'annex', name: 'Annex', category: 'academic', drawn: { x: 120, y: 489 }, position: at(38.6453746, -90.5071157) },
  { no: 20, id: 'dva-3d', name: 'Design & Visual Art / 3D Studio', category: 'academic', drawn: { x: 114, y: 348 }, position: at(38.6466897, -90.5066565) },
  { no: 21, id: 'walker', name: 'Myrtle E. and Earl E. Walker Hall', category: 'academic', inside: 'College of Health Professions', drawn: { x: 403, y: 425 }, position: at(38.6450442, -90.5036132) },
  { no: 22, id: 'potter', name: 'Cookie and T.R. Potter Jr. Hall', category: 'academic', drawn: { x: 279, y: 745 }, position: at(38.6425349, -90.5061855) },
  { no: 23, id: 'mouton', name: 'Mouton Hall', category: 'housing', inside: 'Residence hall', drawn: { x: 463, y: 522 }, position: at(38.6442467, -90.5032431) },
  { no: 24, id: 'hilltop', name: 'Hilltop Student Apartments', category: 'housing', inside: 'Cedar, Elm, Maple, Oak, Pine', drawn: { x: 133, y: 218 }, position: at(38.6478332, -90.5059465) },
  { no: 25, id: 'cove', name: 'Cove House', category: 'housing', drawn: { x: 41, y: 121 }, position: at(38.6489851, -90.5066576) },
  { no: 26, id: 'ranch', name: 'Ranch House', category: 'housing', drawn: { x: 72, y: 110 }, position: at(38.6489992, -90.5062540) },
  { no: 27, id: 'saints-hall', name: 'Saints Hall', category: 'housing', inside: 'Residence hall', drawn: { x: 473, y: 252 }, position: at(38.6465795, -90.5020153) },
  // Not numbered on the 2025 map, but home to Gander Dining Hall.
  // Public listings put Gander Hall at building 1's spot on the 2025 map; confirm with Facilities.
  { id: 'gander', name: 'Gander Hall', category: 'dining', inside: 'Gander Dining Hall', drawn: { x: 392, y: 322 }, position: at(38.6460874, -90.5037087) },
];

/**
 * Positions recorded on campus with the "Place building pins" team tool
 * (Profile → Place building pins). Paste the tool's export between the braces.
 * These replace the approximate positions above.
 */
const RECORDED_POSITIONS: Record<string, { latitude: number; longitude: number }> = {
};

export const CAMPUS_PLACES: CampusPlace[] = BASE_PLACES.map((p) =>
  RECORDED_POSITIONS[p.id] ? { ...p, position: RECORDED_POSITIONS[p.id] } : p,
);

/** Walking directions in the phone's own maps app: Apple Maps on iPhone, Google Maps elsewhere. */
/**
 * Other words students use for a building or what's inside it, so search finds
 * "public safety" → Buder Commons, "duc" → Donius, "dorm" → residence halls.
 * Only list offices you've confirmed are in that building.
 */
export const BUILDING_KEYWORDS: Record<string, string> = {
  lombardi: 'classrooms',
  auditorium: 'theater theatre performances',
  health: 'student health center nurse clinic doctor sick',
  donius: 'duc student center louies food student life',
  chapel: 'church ministry worship mass huttig',
  buder: 'public safety campus police security id card student commons',
  mcnally: 'mcnally',
  simon: 'gym fitness arena basketball volleyball workout simon',
  weber: 'baseball diamond',
  pavilion: 'saints pavilion events',
  'soccer-practice': 'soccer field',
  'athletic-complex': 'soccer softball track stadium fields',
  esports: 'gaming video games esports',
  library: 'study books starbucks coffee counseling life coaching life coach advising',
  'ab-hall': 'ab hall anheuser busch business',
  reid: 'classrooms',
  kernaghan: 'classrooms',
  dva: 'art design studio',
  annex: 'annex',
  'dva-3d': 'art 3d studio sculpture',
  walker: 'nursing health professions',
  potter: 'potter',
  mouton: 'dorm residence hall housing',
  hilltop: 'apartments dorm housing cedar elm maple oak pine',
  cove: 'housing',
  ranch: 'housing',
  'saints-hall': 'dorm residence hall housing',
  gander: 'dining hall food cafeteria meal swipes student service center ssc financial aid registration records',
};

export function directionsUrl(place: CampusPlace) {
  const dest = place.position
    ? `${place.position.latitude},${place.position.longitude}`
    : encodeURIComponent(`${place.name}, Maryville University, St. Louis, MO 63141`);
  if (Platform.OS === 'ios') return `https://maps.apple.com/?daddr=${dest}&dirflg=w`;
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=walking`;
}
