/** The languages of the guided tours. */
export const LANGUAGES = ['it', 'en', 'es', 'fr', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];

export interface AvailableStart {
  /** 0 is Sunday, 1 Monday. */
  weekday: number;
  /** 'HH:MM'. */
  start: string;
}

/** Whole days, 'YYYY-MM-DD', both included. */
export interface Absence {
  from: string;
  to: string;
}

export interface GuideDetails {
  firstName: string;
  lastName: string;
  /** Empty when missing, like the email. */
  phone: string;
  email: string;
  languages: Language[];
  /** The same every week. */
  availability: AvailableStart[];
  absences: Absence[];
}

export interface Guide extends GuideDetails {
  id: number;
  active: boolean;
}

/** A visit of one day, starting at one time. */
export interface Slot {
  /** 'YYYY-MM-DD'. */
  day: string;
  /** 'HH:MM'. */
  start: string;
}

export function canLead(guide: Guide, { day, start }: Slot, language: Language): boolean {
  const weekday = new Date(day).getUTCDay();
  return (
    guide.active &&
    guide.languages.includes(language) &&
    guide.availability.some((available) => available.weekday === weekday && available.start === start) &&
    !guide.absences.some(({ from, to }) => day >= from && day <= to)
  );
}

export class GuideNotFound extends Error {}
