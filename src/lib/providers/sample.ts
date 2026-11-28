import { aviasalesSearchPath } from "../affiliate";
import { getAirport } from "../airports";
import { addDays } from "../dates";
import { distanceKm } from "../geo";
import type { Fare, FareProvider } from "../types";

// Made-up but plausible fares so the app works before API keys exist.
// Deterministic: the same search always returns the same prices.
const AIRLINES = ["6E", "AI", "QP", "SG", "IX"];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export class SampleProvider implements FareProvider {
  readonly name = "Sample data";
  readonly isSample = true;

  constructor(private bookingBaseUrl = "https://www.aviasales.com") {}

  async faresForMonth(origin: string, destination: string, month: string): Promise<Fare[]> {
    const a = getAirport(origin);
    const b = getAirport(destination);
    if (!a || !b || a.code === b.code) return [];
    const km = distanceKm(a, b);
    const fares: Fare[] = [];
    for (let day = `${month}-01`; day.startsWith(month); day = addDays(day, 1)) {
      const seed = hash(`${origin}${destination}${day}`);
      const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
      const weekendBump = weekday === 5 || weekday === 0 ? 1.25 : 1;
      const flights = 2 + (seed % 3);
      for (let i = 0; i < flights; i++) {
        const r = hash(`${seed}-${i}`);
        const stops = km > 2500 ? 1 + (r % 2) : r % 3 === 0 ? 1 : 0;
        const price = Math.round(((2200 + km * 4.2) * weekendBump * (0.75 + (r % 60) / 100) * (stops ? 0.88 : 1)) / 10) * 10;
        const hour = 5 + ((r >>> 4) % 17);
        const minute = ((r >>> 9) % 4) * 15;
        const airline = AIRLINES[(r >>> 12) % AIRLINES.length];
        fares.push({
          origin,
          destination,
          departureAt: `${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+05:30`,
          durationMin: Math.round((km / 750) * 60 + 30 + stops * 120),
          stops,
          airline,
          flightNumber: `${airline} ${100 + (r % 900)}`,
          priceInr: price,
          bookingUrl: new URL(aviasalesSearchPath(origin, destination, day), this.bookingBaseUrl).toString(),
        });
      }
    }
    return fares;
  }
}
