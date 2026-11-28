import { withAffiliate } from "./affiliate";
import { AIRPORTS, getAirport } from "./airports";
import { addDays, dateWindow, daysBetween, formatDay, localDay, monthsOf, parseDay, todayInIndia } from "./dates";
import { distanceKm, nearbyAirports } from "./geo";
import type { Airport, Fare, FareProvider, Option, RankedOption, SearchQuery } from "./types";

/** Self-transfer needs time to collect bags and check in again. */
export const MIN_SELF_TRANSFER_MIN = 180;
export const MAX_SELF_TRANSFER_MIN = 20 * 60;
/** A hub is only worth trying if going through it adds at most this much distance. */
const MAX_HUB_DETOUR = 1.5;
const MAX_HUBS = 4;
const MAX_RESULTS = 20;
const CONCURRENCY = 6;

export type SearchResult = {
  query: SearchQuery;
  providerName: string;
  isSample: boolean;
  origins: Airport[];
  destinations: Airport[];
  hubs: Airport[];
  options: RankedOption[];
  cheapest?: RankedOption;
  cheapestDirect?: RankedOption;
  /** Cheapest single ticket for exactly what was typed: same airports, same day. */
  exactMatch?: RankedOption;
  savingInr?: number;
  dateGrid: { date: string; priceInr: number | null }[];
  warnings: string[];
};

export class SearchInputError extends Error {}

export function validateQuery(q: SearchQuery, today: string): void {
  if (!getAirport(q.origin)) throw new SearchInputError(`Unknown airport: ${q.origin}`);
  if (!getAirport(q.destination)) throw new SearchInputError(`Unknown airport: ${q.destination}`);
  if (q.origin === q.destination) throw new SearchInputError("Origin and destination are the same.");
  if (!parseDay(q.date)) throw new SearchInputError("Pick a valid date.");
  if (q.date < today) throw new SearchInputError("That date is in the past.");
  if (q.flexDays < 0 || q.flexDays > 3) throw new SearchInputError("Flexibility must be 0 to 3 days.");
  if (q.nearbyKm < 0 || q.nearbyKm > 300) throw new SearchInputError("Nearby radius must be 0 to 300 km.");
}

async function pool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

/** Hubs that sit roughly on the way from origin to destination, best first. */
export function pickHubs(origin: Airport, destination: Airport, exclude: Set<string>): Airport[] {
  const direct = distanceKm(origin, destination);
  return AIRPORTS.filter((a) => a.hub && !exclude.has(a.code))
    .map((h) => ({ h, ratio: (distanceKm(origin, h) + distanceKm(h, destination)) / direct }))
    .filter(({ ratio }) => ratio <= MAX_HUB_DETOUR)
    .sort((x, y) => x.ratio - y.ratio)
    .slice(0, MAX_HUBS)
    .map(({ h }) => h);
}

const arrivalMs = (f: Fare) => Date.parse(f.departureAt) + f.durationMin * 60_000;

/** Cheapest valid pairing of a first leg into the hub with a second leg out of it, per departure day. */
export function combineSelfTransfer(first: Fare[], second: Fare[], days: Set<string>): Option[] {
  const outbound = [...second].filter((f) => f.durationMin > 0).sort((a, b) => a.priceInr - b.priceInr);
  const bestByDay = new Map<string, Option & { kind: "self-transfer" }>();
  for (const leg1 of first) {
    const day = localDay(leg1.departureAt);
    if (!days.has(day) || leg1.durationMin <= 0) continue;
    const landed = arrivalMs(leg1);
    const leg2 = outbound.find((f) => {
      const gap = (Date.parse(f.departureAt) - landed) / 60_000;
      return f.origin === leg1.destination && gap >= MIN_SELF_TRANSFER_MIN && gap <= MAX_SELF_TRANSFER_MIN;
    });
    if (!leg2) continue;
    const total = leg1.priceInr + leg2.priceInr;
    const current = bestByDay.get(day);
    if (!current || total < current.legs[0].priceInr + current.legs[1].priceInr) {
      bestByDay.set(day, {
        kind: "self-transfer",
        legs: [leg1, leg2],
        layoverMin: Math.round((Date.parse(leg2.departureAt) - landed) / 60_000),
      });
    }
  }
  return [...bestByDay.values()];
}

function describe(option: Option, q: SearchQuery, marker: string | undefined): RankedOption {
  const legs = option.kind === "single" ? [option.fare] : option.legs;
  const first = legs[0];
  const last = legs[legs.length - 1];
  const priceInr = legs.reduce((sum, f) => sum + f.priceInr, 0);
  const arrival = arrivalMs(last);
  const notes: string[] = [];
  const day = localDay(first.departureAt);
  if (day !== q.date) {
    const diff = daysBetween(q.date, day);
    notes.push(`Leaves ${formatDay(day)}, ${Math.abs(diff)} day${Math.abs(diff) === 1 ? "" : "s"} ${diff < 0 ? "earlier" : "later"}`);
  }
  const awayFrom = (code: string, wanted: string, label: string) => {
    if (code === wanted) return;
    const km = Math.round(distanceKm(getAirport(code)!, getAirport(wanted)!));
    notes.push(`${label} ${code}, ${km} km from ${wanted}`);
  };
  awayFrom(first.origin, q.origin, "From");
  awayFrom(last.destination, q.destination, "Lands at");
  if (option.kind === "self-transfer") {
    notes.push(
      `Self-transfer at ${first.destination}: two separate tickets. Collect bags and check in again; a missed connection is not covered.`,
    );
  }
  const linked = (f: Fare): Fare => ({ ...f, bookingUrl: withAffiliate(f.bookingUrl, { marker, currency: "inr" }) });
  const withLinks: Option =
    option.kind === "single" ? { kind: "single", fare: linked(option.fare) } : { ...option, legs: [linked(option.legs[0]), linked(option.legs[1])] };
  return {
    ...withLinks,
    priceInr,
    departureAt: first.departureAt,
    arrivalAt: new Date(arrival).toISOString(),
    durationMin: Math.round((arrival - Date.parse(first.departureAt)) / 60_000),
    notes,
  };
}

export async function searchFlights(
  q: SearchQuery,
  provider: FareProvider,
  opts: { now?: Date; marker?: string } = {},
): Promise<SearchResult> {
  const today = todayInIndia(opts.now);
  validateQuery(q, today);
  const warnings: string[] = [];
  const days = dateWindow(q.date, q.flexDays, today);
  const daySet = new Set(days);
  const months = monthsOf(days);

  const origins = nearbyAirports(q.origin, q.nearbyKm);
  const destinations = nearbyAirports(q.destination, q.nearbyKm).filter((d) => !origins.some((o) => o.code === d.code));

  type Job = { origin: string; destination: string; month: string };
  const usable = (f: Fare) => Number.isFinite(Date.parse(f.departureAt)) && f.priceInr > 0;
  const fetchAll = async (jobs: Job[]) =>
    (
      await pool(jobs, CONCURRENCY, async (j) => {
        try {
          return (await provider.faresForMonth(j.origin, j.destination, j.month)).filter(usable);
        } catch (err) {
          warnings.push(`Couldn't load ${j.origin} to ${j.destination} for ${j.month}: ${(err as Error).message}`);
          return [];
        }
      })
    ).flat();

  const singleJobs = origins.flatMap((o) =>
    destinations.flatMap((d) => months.map((month) => ({ origin: o.code, destination: d.code, month }))),
  );
  const singles = (await fetchAll(singleJobs)).filter((f) => daySet.has(localDay(f.departureAt)));
  const options: Option[] = singles.map((fare) => ({ kind: "single", fare }));

  let hubs: Airport[] = [];
  if (q.selfTransfer) {
    const exclude = new Set([...origins, ...destinations].map((a) => a.code));
    hubs = pickHubs(getAirport(q.origin)!, getAirport(q.destination)!, exclude);
    // Second legs can leave the day after the last first leg lands.
    const secondMonths = monthsOf([...days, addDays(days[days.length - 1] ?? q.date, 1)]);
    for (const hub of hubs) {
      const [first, second] = await Promise.all([
        fetchAll(months.map((month) => ({ origin: q.origin, destination: hub.code, month }))),
        fetchAll(secondMonths.map((month) => ({ origin: hub.code, destination: q.destination, month }))),
      ]);
      options.push(...combineSelfTransfer(first, second, daySet));
    }
  }

  const ranked = options.map((o) => describe(o, q, opts.marker)).sort((a, b) => a.priceInr - b.priceInr || a.durationMin - b.durationMin);

  const isExact = (r: RankedOption) =>
    r.kind === "single" && r.fare.origin === q.origin && r.fare.destination === q.destination && localDay(r.departureAt) === q.date;
  const exactMatch = ranked.find(isExact);
  const cheapest = ranked[0];
  const cheapestDirect = ranked.find((r) => r.kind === "single" && r.fare.stops === 0);

  const dateGrid = days.map((date) => {
    const best = ranked.find((r) => localDay(r.departureAt) === date);
    return { date, priceInr: best ? best.priceInr : null };
  });

  return {
    query: q,
    providerName: provider.name,
    isSample: provider.isSample,
    origins,
    destinations,
    hubs,
    options: ranked.slice(0, MAX_RESULTS),
    cheapest,
    cheapestDirect,
    exactMatch,
    savingInr: exactMatch && cheapest && cheapest.priceInr < exactMatch.priceInr ? exactMatch.priceInr - cheapest.priceInr : undefined,
    dateGrid,
    warnings,
  };
}

/** Reads a query from URL search params, filling in defaults. Returns null when origin, destination or date is missing. */
export function queryFromParams(params: Record<string, string | string[] | undefined>): SearchQuery | null {
  const get = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  };
  const origin = get("from").toUpperCase();
  const destination = get("to").toUpperCase();
  const date = get("date");
  if (!origin || !destination || !date) return null;
  const num = (k: string, fallback: number) => {
    const n = Number(get(k));
    return get(k) !== "" && Number.isFinite(n) ? n : fallback;
  };
  return {
    origin,
    destination,
    date,
    flexDays: num("flex", 3),
    nearbyKm: num("nearby", 150),
    selfTransfer: get("selfTransfer") !== "0",
  };
}
