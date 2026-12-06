/**
 * Real, public Maryville University information, copied from Maryville's own
 * web pages. Last checked: November 11, 2026.
 *
 * This is public info, so it needs no login or IT approval. It is typed in by
 * hand, so someone must re-check it each semester (or move it into the Saints
 * API so staff can update it without an app release). Each block lists its source.
 */
import type { CampusEvent, DiningLocation } from './types';

export const LAST_CHECKED = 'Nov 11, 2026';

// ---------------------------------------------------------------------------
// Dining hours
// Source: https://www.freshideasdining.com/ganderdining/hours-of-operation
// (Starbucks updated there Nov 11, 2026), https://www.freshideasfood.com/ganderdining/ (linked from
// https://www.maryville.edu/studentlife/campus-life/whats-to-eat/)
// Holiday hours in December/January differ; check the source page.
// ---------------------------------------------------------------------------

/** Hours as [open, close] in 24h "HH:MM", indexed by day: 0 = Sunday … 6 = Saturday. */
type WeekHours = Record<number, [string, string] | null>;
const weekdays = (h: [string, string]) => ({ 1: h, 2: h, 3: h, 4: h, 5: h });
const weekend = (h: [string, string]) => ({ 0: h, 6: h });

export const DINING_SPOTS: { id: string; name: string; where: string; hours: WeekHours; summary: string[] }[] = [
  {
    id: 'gander',
    name: 'Gander Dining Hall',
    where: 'Gander Hall',
    hours: { ...weekdays(['07:30', '20:00']), 5: ['07:30', '19:00'], ...weekend(['10:00', '19:00']) },
    summary: ['Mon–Thu 7:30 AM – 8 PM', 'Fri 7:30 AM – 7 PM', 'Sat–Sun 10 AM – 7 PM'],
  },
  {
    id: 'louies',
    name: 'Louie’s',
    where: 'Donius University Center atrium',
    hours: { ...weekdays(['12:00', '21:00']), ...weekend(['18:00', '20:00']) },
    summary: ['Mon–Fri 12 – 9 PM', 'Sat–Sun 6 – 8 PM'],
  },
  {
    id: 'starbucks',
    name: 'Starbucks',
    where: 'University Library',
    // Updated Nov 11, 2026 from https://www.freshideasdining.com/ganderdining/hours-of-operation
    hours: { ...weekdays(['08:00', '16:00']), ...weekend(['09:00', '13:00']) },
    summary: ['Mon–Fri 8 AM – 4 PM', 'Sat–Sun 9 AM – 1 PM'],
  },
];

export const DINING_SERVICES_PHONE = '314-529-9308';

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
function label(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Day of the week, minutes past midnight, month and date on campus (Central time),
 * so a student whose phone is set to another time zone still sees the right status.
 * Falls back to the phone's own clock if the device can't convert time zones.
 */
export function campusClock(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: 'numeric', month: 'numeric', day: 'numeric', hourCycle: 'h23',
    }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const day = WEEKDAYS.indexOf(get('weekday'));
    const hour = Number(get('hour')) % 24;
    const minute = Number(get('minute'));
    if (day >= 0 && !Number.isNaN(hour) && !Number.isNaN(minute)) {
      return { day, mins: hour * 60 + minute, month: Number(get('month')), date: Number(get('day')) };
    }
  } catch {
    // Older devices without time zone support: use the phone's clock below.
  }
  return { day: now.getDay(), mins: now.getHours() * 60 + now.getMinutes(), month: now.getMonth() + 1, date: now.getDate() };
}

/**
 * Times of year when the regular weekly hours above may not apply.
 * Dates are month/day and repeat every year; a period may wrap past New Year.
 * Add exact break dates here each year once Dining Services posts them.
 */
export const HOURS_NOTICES: { from: [number, number]; to: [number, number]; message: string }[] = [
  { from: [11, 20], to: [11, 30], message: 'Thanksgiving week: dining hours may be different. Check with Dining Services before you go.' },
  { from: [12, 1], to: [1, 20], message: 'Winter break: dining hours change in December and January. Check with Dining Services before you go.' },
];

/** The notice to show today, if any (worked out in campus time). */
export function hoursNotice(now = new Date()): string | null {
  const { month, date } = campusClock(now);
  const today = month * 100 + date;
  for (const n of HOURS_NOTICES) {
    const from = n.from[0] * 100 + n.from[1];
    const to = n.to[0] * 100 + n.to[1];
    const inside = from <= to ? today >= from && today <= to : today >= from || today <= to;
    if (inside) return n.message;
  }
  return null;
}

/** Open / closed right now, worked out from the real weekly hours in campus (Central) time. */
export function diningNow(now = new Date()): DiningLocation[] {
  const { day, mins } = campusClock(now);
  return DINING_SPOTS.map((spot) => {
    const today = spot.hours[day];
    if (today && mins >= toMinutes(today[0]) && mins < toMinutes(today[1])) {
      return { id: spot.id, name: spot.name, status: 'open', detail: `Open until ${label(today[1])} · ${spot.where}` };
    }
    if (today && mins < toMinutes(today[0])) {
      return { id: spot.id, name: spot.name, status: 'closed', detail: `Opens ${label(today[0])} · ${spot.where}` };
    }
    const tomorrow = spot.hours[(day + 1) % 7];
    return {
      id: spot.id,
      name: spot.name,
      status: 'closed',
      detail: tomorrow ? `Opens tomorrow ${label(tomorrow[0])} · ${spot.where}` : `Closed · ${spot.where}`,
    };
  });
}

// ---------------------------------------------------------------------------
// Phone numbers
// Source: https://www.maryville.edu/publicsafety/emergency-numbers/
// and https://www.maryville.edu/studentlife/services-programs/health-wellness/
// ---------------------------------------------------------------------------
export type Contact = { name: string; phone: string; note?: string };

/**
 * Public Safety's main line, staffed 24/7 all year, in Buder Commons.
 * Source: https://www.maryville.edu/publicsafety/ and
 * https://www.maryville.edu/publicsafety/services/ (checked Dec 5, 2026)
 */
export const PUBLIC_SAFETY = {
  phone: '314-529-9500',
  extension: '9500',
  where: 'Buder Family Student Commons',
  buildingId: 'buder',
  email: 'PublicSafetyStaff@maryville.edu',
  url: 'https://www.maryville.edu/publicsafety/',
  services: [
    { title: 'Walking escorts, 24/7', detail: 'An officer will walk with you to or from anywhere on campus. Officers may be on another call, so allow a few minutes.' },
    { title: 'Jump starts', detail: 'Officers can usually jump-start a car on campus. They help find a local service for lockouts and flat tires.' },
    { title: 'Lost or stolen Saints ID', detail: 'Call Public Safety. Replacement cards cost $25 at the Public Safety office.' },
    { title: 'Locked out of your room?', detail: 'Contact Residential Life or your RA on duty. Public Safety doesn’t do residence hall lockouts.' },
    { title: 'Blue light phones', detail: 'Emergency phones around campus ring straight to Public Safety.' },
  ],
};

export const SAFETY_CONTACTS: Contact[] = [
  { name: 'Emergency (police, fire, medical)', phone: '911', note: 'From a campus phone, dial 8 for an outside line first' },
  { name: 'Public Safety (24/7)', phone: PUBLIC_SAFETY.phone, note: 'Ext. 9500 from a campus phone' },
  { name: 'Director of Public Safety', phone: '314-529-9564' },
  { name: 'Public Safety Office Manager', phone: '314-529-9553' },
  { name: 'Town & Country Police (non-emergency)', phone: '314-737-4600' },
  { name: 'St. Luke’s Hospital', phone: '314-434-1500' },
  { name: 'Poison Control', phone: '800-222-1222' },
];

export const CAMPUS_CONTACTS: Contact[] = [
  { name: 'Office of Residential Life', phone: '314-529-9552' },
  { name: 'Facilities Management and Planning', phone: '314-529-9304' },
  { name: 'Office of Student Life', phone: '314-529-9485' },
  { name: 'Campus Ministry', phone: '314-529-9521' },
  { name: 'Library', phone: '314-529-9595' },
  { name: 'Dining Services', phone: DINING_SERVICES_PHONE },
];

export const HEALTH = {
  studentHealth: {
    hours: 'Weekdays 9 AM – 4 PM',
    where: 'Behind the University Library (use Parking Lot 17)',
    phone: '314-529-9520',
    email: 'studenthealth@maryville.edu',
  },
  counseling: {
    hours: 'Mon–Thu 9 AM – 6 PM · Fri 9 AM – 5 PM',
    where: 'Behind Starbucks in the University Library',
    phone: '314-529-9556',
    crisisLine: '314-529-6630',
    email: 'counseling@maryville.edu',
  },
  bookingUrl: 'https://maryville.medicatconnect.com',
};

export const LIBRARY = {
  phone: '314-529-9595',
  address: '650 Maryville University Drive, St. Louis, MO 63141',
  url: 'https://maryville.edu/library',
  askUrl: 'https://libguides.maryville.edu/ask',
  email: 'reference@maryville.edu',
};

// ---------------------------------------------------------------------------
// Event news
// Source: https://www.maryville.edu/mpress/category/events
// These are recent stories, not a calendar of upcoming events. Maryville's
// public site doesn't offer an upcoming-events feed we could find; ask
// Student Engagement whether one exists (e.g. an Engage / CampusGroups calendar).
// ---------------------------------------------------------------------------
export const EVENTS_NEWS_URL = 'https://www.maryville.edu/mpress/category/events';

export const EVENT_NEWS: CampusEvent[] = [
  {
    id: 'kids-rock-cancer',
    title: 'Music Therapy students and alums turn up the volume for Kids Rock Cancer',
    startsAt: '2026-10-19T12:00:00-05:00',
    location: 'Maryville News',
    url: 'https://www.maryville.edu/mpress/maryville-music-therapy-students-and-alums-turn-up-the-volume-for-kids-rock-cancer/',
  },
  {
    id: 'esports-lcs',
    title: 'Maryville faces Disguised for a spot in the LCS',
    startsAt: '2026-10-12T12:00:00-05:00',
    location: 'Mexico City',
    url: 'https://www.maryville.edu/mpress/maryville-one-win-from-college-esports-first/',
  },
  {
    id: 'mro-2026',
    title: 'MRO 2026: Saints show up for St. Louis',
    startsAt: '2026-09-28T12:00:00-05:00',
    location: 'St. Louis',
    url: 'https://www.maryville.edu/mpress/mro-2026-saints-show-up-for-st-louis/',
  },
  {
    id: 'nami',
    title: 'NAMI On Campus named Chapter of the Year',
    startsAt: '2026-09-23T12:00:00-05:00',
    location: 'Maryville News',
    url: 'https://www.maryville.edu/mpress/maryville-nami-named-chapter-of-the-year/',
  },
  {
    id: 'homecoming-2026',
    title: 'Homecoming 2026 at Maryville University',
    startsAt: '2026-08-14T12:00:00-05:00',
    location: 'Maryville University',
    url: 'https://www.maryville.edu/mpress/homecoming-2026/',
  },
];

// ---------------------------------------------------------------------------
// Advising, student services, course materials, tech help
// Sources (checked Dec 5, 2026):
//  https://www.maryville.edu/studentsuccess/life-coaching/
//  https://maryville.edu/academicaffairs/academic-advising
//  https://maryville.edu/ssc
//  https://activation.maryville.edu/course-materials/
//  https://www.maryville.edu/textbook-program-cost-general-information
//  https://maryville.edu/academicaffairs/center-teaching-learning/adjunctfaculty/information-technology-resources
// ---------------------------------------------------------------------------

/** First-year students are assigned a life coach, who also serves as their academic adviser. */
export const ADVISING = {
  lifeCoachEmail: 'lifecoach@maryville.edu',
  lifeCoachWhere: 'University Library',
  lifeCoachingUrl: 'https://www.maryville.edu/studentsuccess/life-coaching/',
  advisingUrl: 'https://maryville.edu/academicaffairs/academic-advising',
};

/** Student Service Center: registration, records, financial aid and student accounts. */
export const STUDENT_SERVICE_CENTER = {
  phone: '314-529-9360',
  email: 'ssc@maryville.edu',
  where: 'Gander Hall 124',
  buildingId: 'gander',
  hours: 'Mon–Fri 8 AM – 5 PM',
  url: 'https://maryville.edu/ssc',
};

export const COURSE_MATERIALS = {
  /** Look up the books and materials for each course. */
  url: 'https://activation.maryville.edu/course-materials/',
  /** Explains when textbooks are included in the One Fee. */
  textbookProgramUrl: 'https://www.maryville.edu/textbook-program-cost-general-information',
};

export const TECH_HELP = {
  url: 'https://techsupport.maryville.edu',
  emailHelpUrl: 'https://maryville.edu/e-mail',
};
