export type Airport = {
  code: string;
  city: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  /** Used as a connection point for self-transfer routes. */
  hub?: boolean;
};

/** One bookable single-ticket fare as a provider reports it. */
export type Fare = {
  origin: string;
  destination: string;
  /** ISO date-time of departure, with offset. */
  departureAt: string;
  /** Total travel time in minutes. */
  durationMin: number;
  stops: number;
  airline: string;
  flightNumber?: string;
  priceInr: number;
  /** Absolute booking URL, before the affiliate marker is added. */
  bookingUrl: string;
};

export type SearchQuery = {
  origin: string;
  destination: string;
  /** YYYY-MM-DD */
  date: string;
  /** Days either side of `date` to also search, 0 to 3. */
  flexDays: number;
  /** Radius around each airport to include other airports, 0 = off. */
  nearbyKm: number;
  selfTransfer: boolean;
};

export type Option =
  | { kind: "single"; fare: Fare }
  | { kind: "self-transfer"; legs: [Fare, Fare]; layoverMin: number };

export type RankedOption = Option & {
  priceInr: number;
  departureAt: string;
  arrivalAt: string;
  durationMin: number;
  /** Why it differs from the exact search typed: other date, other airport, self-transfer. */
  notes: string[];
};

export interface FareProvider {
  readonly name: string;
  readonly isSample: boolean;
  /** Cheapest known fares from origin to destination departing in the given month (YYYY-MM). */
  faresForMonth(origin: string, destination: string, month: string): Promise<Fare[]>;
}
