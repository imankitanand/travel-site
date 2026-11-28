import { AIRPORTS, getAirport } from "./airports";
import type { Airport } from "./types";

const EARTH_RADIUS_KM = 6371;

export function distanceKm(a: Pick<Airport, "lat" | "lon">, b: Pick<Airport, "lat" | "lon">): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** The airport itself first, then other airports within `radiusKm`, nearest first. */
export function nearbyAirports(code: string, radiusKm: number): Airport[] {
  const home = getAirport(code);
  if (!home) return [];
  if (radiusKm <= 0) return [home];
  const others = AIRPORTS.filter((a) => a.code !== home.code)
    .map((a) => ({ a, d: distanceKm(home, a) }))
    .filter(({ d }) => d <= radiusKm)
    .sort((x, y) => x.d - y.d)
    .map(({ a }) => a);
  return [home, ...others];
}
