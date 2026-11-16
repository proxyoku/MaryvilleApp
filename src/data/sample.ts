import { diningNow, EVENT_NEWS } from './maryville';
import type { DataSource, Student } from './types';

/**
 * Data used until the Saints API exists.
 *  - Dining hours and event news are REAL public Maryville info (see ./maryville.ts).
 *  - Everything personal (Canvas, balances, classes, parking counts, notices) is SAMPLE data.
 * Dates are built relative to today so the app always looks current.
 */
function at(dayOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const sampleStudent: Student = {
  id: 'demo',
  name: 'Jordan Ellis',
  firstName: 'Jordan',
  email: 'jellis@example.edu',
  studentId: '0048213',
  program: 'Undergraduate · Biology',
  role: 'Student',
  school: 'A&S',
  major: 'Biology',
};

const wait = <T,>(value: T): Promise<T> => new Promise((r) => setTimeout(() => r(value), 150));

export const sampleSource: DataSource = {
  assignments: () =>
    wait([
      { id: 'a1', title: 'Lab Report 4', course: 'BIO 210', dueAt: at(0, 23, 59) },
      { id: 'a2', title: 'Discussion post: Week 11', course: 'PSYC 101', dueAt: at(2, 17) },
      { id: 'a3', title: 'Quiz 7', course: 'MATH 150', dueAt: at(5, 9) },
    ]),
  grades: () =>
    wait([
      { course: 'BIO 210', name: 'Cell Biology', grade: 'A−' },
      { course: 'PSYC 101', name: 'Intro to Psychology', grade: 'B+' },
      { course: 'MATH 150', name: 'Calculus I', grade: 'A' },
    ]),
  schedule: () =>
    wait([
      { id: 'c1', course: 'BIO 210', name: 'Cell Biology', startsAt: at(0, 10), location: 'Kernaghan Hall 214' },
      { id: 'c2', course: 'PSYC 101', name: 'Intro to Psychology', startsAt: at(0, 13), location: 'Online · Canvas' },
      { id: 'c3', course: 'MATH 150', name: 'Calculus I', startsAt: at(1, 9), location: 'Kernaghan Hall 108' },
    ]),
  dining: () => wait(diningNow()),
  balances: () => wait({ diningDollars: 142.5, saintDollars: 25, printBalance: 8.2, mealSwipesLeft: 9 }),
  parking: () =>
    wait([
      { id: 'p1', name: 'Lot C (Commuter)', open: 38, capacity: 210 },
      { id: 'p2', name: 'Garage · Level 3', open: 6, capacity: 120 },
      { id: 'p3', name: 'Lot A (Visitor)', open: 0, capacity: 60 },
    ]),
  events: () => wait(EVENT_NEWS),
  notices: () =>
    wait([
      { id: 'n1', title: 'Lab Report 4 due tonight', detail: 'Canvas · BIO 210' },
      { id: 'n2', title: 'Package ready at the Mailroom', detail: 'Pick up within 7 days' },
    ]),
};
