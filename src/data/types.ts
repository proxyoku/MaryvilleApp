/** Shapes of the data the app shows. The sample data and the Saints API both return these. */

export type Student = {
  id: string;
  name: string;
  firstName: string;
  email: string;
  studentId?: string;
  program?: string;
  /** As printed on the Saints ID: role ("Student"), school ("A&S") and major. */
  role?: string;
  school?: string;
  major?: string;
};

export type Assignment = {
  id: string;
  title: string;
  course: string;
  dueAt: string; // ISO date-time
  url?: string;
};

export type CourseGrade = { course: string; name: string; grade: string };

export type ClassMeeting = {
  id: string;
  course: string;
  name: string;
  startsAt: string; // ISO date-time
  location: string;
};

export type DiningLocation = {
  id: string;
  name: string;
  status: 'open' | 'closed';
  detail: string; // e.g. "Lunch until 2:00 PM"
};

/** The balances shown on the Saints ID card (from the campus card system). */
export type Balances = {
  diningDollars: number;
  saintDollars: number;
  printBalance: number; // "Print Dollars" on the card
  mealSwipesLeft: number;
};

export type ParkingLot = {
  id: string;
  name: string;
  open: number;
  capacity: number;
};

export type CampusEvent = {
  id: string;
  title: string;
  startsAt: string;
  location: string;
  url?: string;
};

export type Notice = { id: string; title: string; detail: string };

/**
 * Everything the app can ask for. Swap the implementation (sample vs. Saints API)
 * without touching any screen.
 */
export interface DataSource {
  assignments(): Promise<Assignment[]>;
  grades(): Promise<CourseGrade[]>;
  schedule(): Promise<ClassMeeting[]>;
  dining(): Promise<DiningLocation[]>;
  balances(): Promise<Balances>;
  parking(): Promise<ParkingLot[]>;
  events(): Promise<CampusEvent[]>;
  notices(): Promise<Notice[]>;
}
