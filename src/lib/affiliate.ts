/**
 * Aviasales search path for a one-way trip: /search/DEL1012BOM1 means
 * Delhi to Mumbai on 10 December, 1 adult.
 */
export function aviasalesSearchPath(origin: string, destination: string, day: string, adults = 1): string {
  const [, mm, dd] = day.split("-");
  return `/search/${origin}${dd}${mm}${destination}${adults}`;
}

/** Adds the partner marker (so the booking earns commission) and INR currency to a booking URL. */
export function withAffiliate(url: string, opts: { marker?: string; currency?: string } = {}): string {
  const u = new URL(url);
  if (opts.marker) u.searchParams.set("marker", opts.marker);
  if (opts.currency) u.searchParams.set("currency", opts.currency);
  return u.toString();
}
