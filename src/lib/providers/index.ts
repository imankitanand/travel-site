import type { FareProvider } from "../types";
import { SampleProvider } from "./sample";
import { TravelpayoutsProvider } from "./travelpayouts";

let provider: FareProvider | undefined;

/** Real Travelpayouts data when a token is configured, otherwise sample data. */
export function getProvider(): FareProvider {
  if (provider) return provider;
  const token = process.env.TRAVELPAYOUTS_TOKEN?.trim();
  const bookingBaseUrl = process.env.AFFILIATE_BASE_URL || "https://www.aviasales.com";
  provider = token
    ? new TravelpayoutsProvider({ token, market: process.env.TRAVELPAYOUTS_MARKET || "in", bookingBaseUrl })
    : new SampleProvider(bookingBaseUrl);
  return provider;
}
