/** How far ahead a visit can be booked. */
const MONTHS_AHEAD = 3;

// The time of the museum, whatever the time zone of the server.
const rossano = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function museumTime(now: Date): { day: string; time: string } {
  const parts = Object.fromEntries(rossano.formatToParts(now).map(({ type, value }) => [type, value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

/** From today to the same day three months later, or the end of that month when it is shorter. */
export function bookableDays(today: string): string[] {
  const [year, month, day] = today.split('-').map(Number);
  // Day 0 of the following month is the last day of this one.
  const lastOfMonth = new Date(Date.UTC(year, month + MONTHS_AHEAD, 0)).getUTCDate();
  const end = Date.UTC(year, month - 1 + MONTHS_AHEAD, Math.min(day, lastOfMonth));

  const days: string[] = [];
  for (let offset = 0; Date.UTC(year, month - 1, day + offset) <= end; offset += 1) {
    days.push(new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10));
  }
  return days;
}

/** No day gone by. The window of three months is for the visitors only: the administrator has no limit. */
export function canBeBooked(day: string, today: string, byAdmin: boolean): boolean {
  return byAdmin ? day >= today : bookableDays(today).includes(day);
}

/**
 * Contacts are kept for 12 months, to the anniversary of the visit included: those of a visit before this day are
 * erased. The 29th of February, a year back, rolls over to the 1st of March: the visit of the 28th is then erased.
 */
export function contactsErasedBefore(now: Date): string {
  const [year, month, day] = museumTime(now).day.split('-').map(Number);
  return new Date(Date.UTC(year - 1, month - 1, day)).toISOString().slice(0, 10);
}
