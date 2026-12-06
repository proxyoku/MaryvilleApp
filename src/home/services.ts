import type { ComponentProps } from 'react';
import type { Feather } from '@expo/vector-icons';

import type { Tone } from '@/ui/theme';

export type IconName = ComponentProps<typeof Feather>['name'];

export type ServiceId =
  | 'canvas' | 'dining' | 'events' | 'workorder' | 'saintsid' | 'gym' | 'parking' | 'library'
  | 'shuttle' | 'printing' | 'laundry' | 'mail' | 'health' | 'advising' | 'safety' | 'bookstore' | 'techhelp';

export type Service = { id: ServiceId; name: string; description: string; tone: Tone; icon: IconName };

/** Every service in the app. Order here is the order shown in "More". */
export const SERVICES: Record<ServiceId, Service> = {
  canvas:    { id: 'canvas',    name: 'Canvas',        description: 'Courses, assignments & grades',     tone: 'orange', icon: 'book-open' },
  dining:    { id: 'dining',    name: 'Dining',        description: 'Hours, menus & Dining Dollars',     tone: 'amber',  icon: 'coffee' },
  events:    { id: 'events',    name: 'Events',        description: 'What’s happening on campus',        tone: 'blue',   icon: 'calendar' },
  workorder: { id: 'workorder', name: 'Work Order',    description: 'Report a housing maintenance issue', tone: 'grey',  icon: 'tool' },
  saintsid:  { id: 'saintsid',  name: 'Saints ID',     description: 'Your mobile campus ID',             tone: 'violet', icon: 'credit-card' },
  gym:       { id: 'gym',       name: 'Gym',           description: 'Fitness center hours & capacity',   tone: 'red',    icon: 'activity' },
  parking:   { id: 'parking',   name: 'Parking',       description: 'Permit & lot availability',         tone: 'blue',   icon: 'navigation' },
  library:   { id: 'library',   name: 'Library',       description: 'Study rooms & hours',               tone: 'teal',   icon: 'book' },
  shuttle:   { id: 'shuttle',   name: 'Shuttle',       description: 'Campus shuttle times',              tone: 'green',  icon: 'truck' },
  printing:  { id: 'printing',  name: 'Printing',      description: 'Print balance & locations',         tone: 'grey',   icon: 'printer' },
  laundry:   { id: 'laundry',   name: 'Laundry',       description: 'Machine availability',              tone: 'teal',   icon: 'droplet' },
  mail:      { id: 'mail',      name: 'Mailroom',      description: 'Packages waiting for pickup',       tone: 'amber',  icon: 'package' },
  health:    { id: 'health',    name: 'Health Center', description: 'Appointments & counseling',         tone: 'red',    icon: 'heart' },
  advising:  { id: 'advising',  name: 'Advising',      description: 'Life coaching & Student Service Center', tone: 'violet', icon: 'users' },
  safety:    { id: 'safety',    name: 'Campus Safety', description: 'Escorts & emergency contacts',      tone: 'green',  icon: 'shield' },
  bookstore: { id: 'bookstore', name: 'Bookstore',     description: 'Textbooks & Saints gear',           tone: 'orange', icon: 'shopping-bag' },
  techhelp:  { id: 'techhelp',  name: 'Tech Help',     description: 'Wi-Fi, email, Canvas & password help', tone: 'blue',  icon: 'monitor' },
};

/**
 * Extra words students might search for, so "food" finds Dining and "wifi" finds Tech Help.
 * Name and description are always searched too.
 */
export const SEARCH_KEYWORDS: Partial<Record<ServiceId, string>> = {
  canvas: 'classes homework assignments grades courses',
  dining: 'food eat meal lunch dinner breakfast coffee starbucks louies gander swipes',
  events: 'activities clubs news things to do',
  workorder: 'maintenance repair broken room housing dorm fix',
  saintsid: 'id card student id wallet balance',
  gym: 'fitness workout exercise athletics simon',
  parking: 'car lot permit garage commuter',
  library: 'study books research librarian quiet',
  printing: 'print printer copy',
  mail: 'mail packages mailroom amazon delivery',
  health: 'doctor nurse sick clinic counseling mental health therapy',
  advising: 'adviser advisor life coach registration register records financial aid ssc student service center',
  safety: 'police emergency escort security public safety 911 help',
  bookstore: 'textbooks books course materials m store merch apparel',
  techhelp: 'wifi wi-fi internet email password login help desk it computer',
};

export const ALL_SERVICE_IDS = Object.keys(SERVICES) as ServiceId[];

export type Audience = 'resident' | 'commuter';

/** Home-screen shortcuts for each kind of student. "More" is always added as the 6th tile. */
export const PRESETS: Record<Audience, ServiceId[]> = {
  resident: ['canvas', 'dining', 'events', 'workorder', 'saintsid'],
  commuter: ['canvas', 'parking', 'events', 'library', 'saintsid'],
};

export const MAX_SHORTCUTS = 5;

export function isServiceId(value: unknown): value is ServiceId {
  return typeof value === 'string' && value in SERVICES;
}
