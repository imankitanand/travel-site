import { AIRPORTS, getAirport } from "@/lib/airports";
import { addDays, formatDay, localDay, localTime, todayInIndia } from "@/lib/dates";
import { getProvider } from "@/lib/providers";
import { queryFromParams, searchFlights, SearchInputError, type SearchResult } from "@/lib/search";
import type { RankedOption, SearchQuery } from "@/lib/types";
import { duration, inr } from "./format";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const query = queryFromParams(params);
  let result: SearchResult | null = null;
  let error: string | null = null;
  if (query) {
    try {
      result = await searchFlights(query, getProvider(), { marker: process.env.TRAVELPAYOUTS_MARKER });
    } catch (err) {
      if (!(err instanceof SearchInputError)) throw err;
      error = err.message;
    }
  }
  const defaults: SearchQuery = query ?? {
    origin: "DEL",
    destination: "BOM",
    date: addDays(todayInIndia(), 21),
    flexDays: 3,
    nearbyKm: 150,
    selfTransfer: true,
  };

  return (
    <main>
      <header className="hero">
        <h1>Find the cheapest way to fly</h1>
        <p>We search nearby dates, nearby airports and self-transfer routes in one go, so you don&apos;t have to run 50 searches.</p>
      </header>

      <SearchForm q={defaults} />

      {error && <p className="error">{error}</p>}
      {result && <Results r={result} />}
    </main>
  );
}

function SearchForm({ q }: { q: SearchQuery }) {
  return (
    <form className="search" method="get">
      <datalist id="airports">
        {AIRPORTS.map((a) => (
          <option key={a.code} value={a.code}>{`${a.city} · ${a.name}`}</option>
        ))}
      </datalist>
      <label>
        From
        <input name="from" list="airports" defaultValue={q.origin} required maxLength={3} placeholder="DEL" />
      </label>
      <label>
        To
        <input name="to" list="airports" defaultValue={q.destination} required maxLength={3} placeholder="BOM" />
      </label>
      <label>
        Date
        <input name="date" type="date" defaultValue={q.date} min={todayInIndia()} required />
      </label>
      <label>
        Flexible by
        <select name="flex" defaultValue={String(q.flexDays)}>
          <option value="0">Exact date</option>
          <option value="1">± 1 day</option>
          <option value="2">± 2 days</option>
          <option value="3">± 3 days</option>
        </select>
      </label>
      <label>
        Nearby airports
        <select name="nearby" defaultValue={String(q.nearbyKm)}>
          <option value="0">Off</option>
          <option value="75">Within 75 km</option>
          <option value="150">Within 150 km</option>
          <option value="250">Within 250 km</option>
        </select>
      </label>
      <label>
        Self-transfer
        <select name="selfTransfer" defaultValue={q.selfTransfer ? "1" : "0"}>
          <option value="1">Include</option>
          <option value="0">Don&apos;t include</option>
        </select>
      </label>
      <button type="submit">Search</button>
    </form>
  );
}

function Results({ r }: { r: SearchResult }) {
  const q = r.query;
  const place = (code: string) => getAirport(code)?.city ?? code;
  return (
    <section className="results">
      {r.isSample && (
        <p className="banner">
          Showing <strong>sample prices</strong>. Add a Travelpayouts token to see real fares.
        </p>
      )}

      {r.cheapest ? (
        <div className="summary">
          <div>
            <span className="label">Cheapest found</span>
            <span className="big">{inr(r.cheapest.priceInr)}</span>
          </div>
          {r.exactMatch && (
            <div>
              <span className="label">
                Your exact search ({q.origin} to {q.destination}, {formatDay(q.date)})
              </span>
              <span className="big muted">{inr(r.exactMatch.priceInr)}</span>
            </div>
          )}
          {r.savingInr ? (
            <div>
              <span className="label">You save</span>
              <span className="big good">{inr(r.savingInr)}</span>
            </div>
          ) : (
            r.exactMatch && <p className="muted">Your exact search is already the cheapest option.</p>
          )}
        </div>
      ) : (
        <p className="muted">
          No fares found for {place(q.origin)} to {place(q.destination)} around {formatDay(q.date)}. Try more flexible dates or a wider radius.
        </p>
      )}

      {r.dateGrid.length > 1 && (
        <div className="grid">
          {r.dateGrid.map((d) => (
            <div key={d.date} className={`day${d.date === q.date ? " picked" : ""}${d.priceInr !== null && d.priceInr === r.cheapest?.priceInr ? " best" : ""}`}>
              <span>{formatDay(d.date)}</span>
              <strong>{d.priceInr === null ? "–" : inr(d.priceInr)}</strong>
            </div>
          ))}
        </div>
      )}

      <p className="scope muted">
        Searched {r.origins.map((a) => a.code).join(", ")} to {r.destinations.map((a) => a.code).join(", ")}
        {r.hubs.length > 0 && <>, with self-transfer via {r.hubs.map((a) => a.code).join(", ")}</>}. Prices are recent cached fares
        in INR; confirm the final price on the booking site.
      </p>

      <ol className="options">
        {r.options.map((o, i) => (
          <OptionRow key={i} o={o} best={o === r.cheapest} direct={o === r.cheapestDirect} />
        ))}
      </ol>

      {r.warnings.length > 0 && (
        <details className="warnings">
          <summary>{r.warnings.length} source request(s) failed</summary>
          <ul>
            {r.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function OptionRow({ o, best, direct }: { o: RankedOption; best: boolean; direct: boolean }) {
  const legs = o.kind === "single" ? [o.fare] : o.legs;
  return (
    <li className={`option${o.kind === "self-transfer" ? " risky" : ""}`}>
      <div className="price">
        {inr(o.priceInr)}
        {best && <span className="tag good">Cheapest</span>}
        {direct && <span className="tag">Cheapest non-stop</span>}
        {o.kind === "self-transfer" && <span className="tag warn">Self-transfer</span>}
      </div>
      <div className="legs">
        {legs.map((f, i) => (
          <div key={i} className="leg">
            <span className="route">
              {f.origin} → {f.destination}
            </span>
            <span>
              {formatDay(localDay(f.departureAt))}, {localTime(f.departureAt)}
            </span>
            <span>{duration(f.durationMin)}</span>
            <span>{f.stops === 0 ? "Non-stop" : `${f.stops} stop${f.stops > 1 ? "s" : ""}`}</span>
            <span className="muted">{f.flightNumber ?? f.airline}</span>
            {legs.length > 1 && <span className="muted">{inr(f.priceInr)}</span>}
            <a className="book" href={f.bookingUrl} target="_blank" rel="noopener sponsored">
              {legs.length > 1 ? `Book leg ${i + 1}` : "Book"}
            </a>
          </div>
        ))}
        {o.kind === "self-transfer" && <p className="muted small">{duration(o.layoverMin)} at {legs[0].destination} between flights.</p>}
        {o.notes.length > 0 && (
          <ul className="notes">
            {o.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
