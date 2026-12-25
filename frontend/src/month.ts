// Months are 'YYYY-MM' and days 'YYYY-MM-DD', never read in the time zone of the browser.

/** Empty places before the first day, in a week that starts on Monday. */
export function leadingBlanks(month: string): number {
  return (new Date(`${month}-01`).getUTCDay() + 6) % 7;
}

export function daysOfMonth(month: string): string[] {
  const [year, number] = month.split('-').map(Number);
  // Day 0 of the following month is the last day of this one.
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`);
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
