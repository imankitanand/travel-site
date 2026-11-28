import type { Fare, FareProvider } from "../types";

// Aviasales Data API v3: cached prices from real searches on Aviasales.
// Docs: https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API
const ENDPOINT = "https://api.travelpayouts.com/aviasales/v3/prices_for_dates";
const CACHE_TTL_MS = 30 * 60_000;

type ApiTicket = {
  origin: string;
  destination: string;
  origin_airport?: string;
  destination_airport?: string;
  price: number;
  airline: string;
  flight_number?: string | number;
  departure_at: string;
  transfers: number;
  duration?: number;
  duration_to?: number;
  link: string;
};

type ApiResponse = { success: boolean; data?: ApiTicket[]; error?: string; currency?: string };

export type TravelpayoutsOptions = {
  token: string;
  market?: string;
  bookingBaseUrl?: string;
  fetchImpl?: typeof fetch;
};

export class TravelpayoutsProvider implements FareProvider {
  readonly name = "Travelpayouts (Aviasales cached prices)";
  readonly isSample = false;
  private cache = new Map<string, { at: number; fares: Promise<Fare[]> }>();

  constructor(private opts: TravelpayoutsOptions) {}

  faresForMonth(origin: string, destination: string, month: string): Promise<Fare[]> {
    const key = `${origin}-${destination}-${month}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.fares;
    const fares = this.fetchMonth(origin, destination, month);
    this.cache.set(key, { at: Date.now(), fares });
    fares.catch(() => this.cache.delete(key));
    return fares;
  }

  private async fetchMonth(origin: string, destination: string, month: string): Promise<Fare[]> {
    const params = new URLSearchParams({
      origin,
      destination,
      departure_at: month,
      one_way: "true",
      unique: "false",
      sorting: "price",
      direct: "false",
      currency: "inr",
      limit: "1000",
      page: "1",
    });
    if (this.opts.market) params.set("market", this.opts.market);
    const doFetch = this.opts.fetchImpl ?? fetch;
    const res = await doFetch(`${ENDPOINT}?${params}`, {
      headers: { "X-Access-Token": this.opts.token, "Accept-Encoding": "gzip" },
    });
    if (!res.ok) throw new Error(`Travelpayouts ${origin}-${destination} ${month}: HTTP ${res.status}`);
    const body = (await res.json()) as ApiResponse;
    if (!body.success) throw new Error(`Travelpayouts ${origin}-${destination} ${month}: ${body.error ?? "failed"}`);
    const base = this.opts.bookingBaseUrl ?? "https://www.aviasales.com";
    return (body.data ?? []).map((t) => ({
      origin: t.origin_airport ?? t.origin,
      destination: t.destination_airport ?? t.destination,
      departureAt: t.departure_at,
      durationMin: t.duration_to ?? t.duration ?? 0,
      stops: t.transfers,
      airline: t.airline,
      flightNumber: t.flight_number != null ? `${t.airline} ${t.flight_number}` : undefined,
      priceInr: t.price,
      bookingUrl: new URL(t.link, base).toString(),
    }));
  }
}
