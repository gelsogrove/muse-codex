import type { CalendarSettings } from '../domain/calendar';

/** A day opened or closed by hand. */
export interface CalendarDayChoice {
  day: string;
  open: boolean;
}

export interface CalendarStore {
  /** The initial settings until someone saves others. */
  getSettings(): Promise<CalendarSettings>;
  saveSettings(settings: CalendarSettings): Promise<void>;
  /** The choices between the two days, both included. */
  findDays(from: string, to: string): Promise<CalendarDayChoice[]>;
  saveDay(day: string, open: boolean): Promise<void>;
  deleteDay(day: string): Promise<void>;
}
