# Cheapest Flights

Finds the cheapest way to fly from A to B by searching, in one go, what people
usually check by hand one search at a time:

- **Flexible dates:** up to 3 days either side, shown as a price-by-day strip.
- **Nearby airports:** other airports within a radius at both ends (e.g. Hindon for Delhi, Mopa for Goa).
- **Self-transfer:** two separate tickets through a hub on the way (Mumbai, Hyderabad, Bengaluru…),
  with at least 3 hours to change. These are clearly labelled, because a missed connection isn't covered.

Each result says how it differs from what you typed and how much it saves.
Prices are in INR and tuned for India. Booking goes out through affiliate links.

The plan behind this lives in the project doc "Cheapest-flight finder: feasibility and MVP plan".

## Data

Prices come from the [Travelpayouts / Aviasales Data API](https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API):
recent cached fares from real searches, free with a partner token. One request returns a whole month for an
airport pair, so a ±3-day, nearby-airport, self-transfer search costs roughly 10 to 30 requests.
Responses are cached in memory for 30 minutes.

Without a token the app runs on built-in **sample data** (made up but deterministic) and says so on the page.

## Running it

```bash
npm install
cp .env.example .env.local   # add TRAVELPAYOUTS_TOKEN and TRAVELPAYOUTS_MARKER for real data
npm run dev                  # http://localhost:3000
npm test
npm run typecheck
```

JSON API: `GET /api/search?from=DEL&to=GOI&date=2026-12-19&flex=3&nearby=150&selfTransfer=1`

## Layout

- `src/lib/search.ts`: expands airports × dates, finds self-transfer pairs, ranks and labels results
- `src/lib/providers/`: Travelpayouts client and the sample-data provider
- `src/lib/airports.ts`: starter list of Indian and popular international airports
- `src/app/`: search page and API route
- `legacy-landing/`: the original static landing page, kept for reference

## Next

Price alerts by email (Postgres + cron), return trips, the full OurAirports dataset, and a live price check before the booking click.
