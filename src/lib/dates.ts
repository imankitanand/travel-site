const DAY_MS = 86_400_000;

/** Parses YYYY-MM-DD as a calendar day (UTC midnight), or null if invalid. */
export function parseDay(day: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const d = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== day ? null : d;
}

export function addDays(day: string, n: number): string {
  const d = parseDay(day);
  if (!d) throw new Error(`Invalid day: ${day}`);
  return new Date(d.getTime() + n * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseDay(to)!.getTime() - parseDay(from)!.getTime()) / DAY_MS);
}

/** Every day from date-flex to date+flex, skipping days before `today`. */
export function dateWindow(date: string, flexDays: number, today: string): string[] {
  const days: string[] = [];
  for (let i = -flexDays; i <= flexDays; i++) {
    const d = addDays(date, i);
    if (d >= today) days.push(d);
  }
  return days;
}

/** The distinct YYYY-MM months that the given days fall in. */
export function monthsOf(days: string[]): string[] {
  return [...new Set(days.map((d) => d.slice(0, 7)))];
}

/** The calendar day of an ISO date-time, as written (i.e. local to the airport). */
export function localDay(iso: string): string {
  return iso.slice(0, 10);
}

export function localTime(iso: string): string {
  return iso.slice(11, 16);
}

export function formatDay(day: string): string {
  const d = parseDay(day);
  if (!d) return day;
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

export function todayInIndia(now: Date = new Date()): string {
  // India Standard Time is UTC+5:30 with no daylight saving.
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}
