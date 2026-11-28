import { describe, expect, it } from "vitest";
import { aviasalesSearchPath, withAffiliate } from "./affiliate";
import { dateWindow, monthsOf } from "./dates";
import { nearbyAirports } from "./geo";
import { SampleProvider } from "./providers/sample";
import { combineSelfTransfer, queryFromParams, searchFlights, SearchInputError } from "./search";
import type { Fare, FareProvider } from "./types";

const NOW = new Date("2026-11-28T10:00:00Z");

const fare = (p: Partial<Fare>): Fare => ({
  origin: "DEL",
  destination: "BOM",
  departureAt: "2026-12-10T08:00:00+05:30",
  durationMin: 130,
  stops: 0,
  airline: "6E",
  priceInr: 5000,
  bookingUrl: "https://www.aviasales.com/search/DEL1012BOM1",
  ...p,
});

class FakeProvider implements FareProvider {
  name = "fake";
  isSample = false;
  calls: string[] = [];
  constructor(private fares: Fare[]) {}
  async faresForMonth(o: string, d: string, m: string) {
    this.calls.push(`${o}-${d}-${m}`);
    return this.fares.filter((f) => f.origin === o && f.destination === d && f.departureAt.startsWith(m));
  }
}

describe("dates", () => {
  it("builds a flexible window that skips past days and spans months", () => {
    expect(dateWindow("2026-11-29", 2, "2026-11-28")).toEqual(["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01"]);
    expect(monthsOf(dateWindow("2026-11-30", 1, "2026-11-01"))).toEqual(["2026-11", "2026-12"]);
  });
});

describe("nearbyAirports", () => {
  it("returns the airport first, then neighbours inside the radius", () => {
    expect(nearbyAirports("GOI", 0).map((a) => a.code)).toEqual(["GOI"]);
    expect(nearbyAirports("GOI", 75).map((a) => a.code)).toEqual(["GOI", "GOX"]);
    expect(nearbyAirports("DEL", 150).map((a) => a.code)).toContain("HDO");
  });
});

describe("affiliate links", () => {
  it("builds the Aviasales search path and adds the marker", () => {
    expect(aviasalesSearchPath("DEL", "BOM", "2026-12-10")).toBe("/search/DEL1012BOM1");
    const url = new URL(withAffiliate("https://www.aviasales.com/search/DEL1012BOM1?t=abc", { marker: "12345", currency: "inr" }));
    expect(url.searchParams.get("marker")).toBe("12345");
    expect(url.searchParams.get("t")).toBe("abc");
    expect(url.searchParams.get("currency")).toBe("inr");
  });
});

describe("combineSelfTransfer", () => {
  const days = new Set(["2026-12-10"]);
  const leg1 = fare({ destination: "HYD", departureAt: "2026-12-10T06:00:00+05:30", durationMin: 120, priceInr: 2000 });

  it("requires at least 3 hours to change", () => {
    const tooTight = fare({ origin: "HYD", destination: "MAA", departureAt: "2026-12-10T10:00:00+05:30", priceInr: 1000 });
    expect(combineSelfTransfer([leg1], [tooTight], days)).toEqual([]);
  });

  it("picks the cheapest valid second leg", () => {
    const ok = fare({ origin: "HYD", destination: "MAA", departureAt: "2026-12-10T12:00:00+05:30", priceInr: 1500 });
    const cheaper = fare({ origin: "HYD", destination: "MAA", departureAt: "2026-12-10T18:00:00+05:30", priceInr: 1200 });
    const [combo] = combineSelfTransfer([leg1], [ok, cheaper], days);
    expect(combo.kind).toBe("self-transfer");
    if (combo.kind === "self-transfer") {
      expect(combo.legs[1].priceInr).toBe(1200);
      expect(combo.layoverMin).toBe(600);
    }
  });
});

describe("searchFlights", () => {
  const q = { origin: "DEL", destination: "BOM", date: "2026-12-10", flexDays: 1, nearbyKm: 0, selfTransfer: false };

  it("finds a cheaper day and reports the saving against the exact search", async () => {
    const provider = new FakeProvider([
      fare({ priceInr: 6000 }),
      fare({ departureAt: "2026-12-11T09:00:00+05:30", priceInr: 4200 }),
      fare({ departureAt: "2026-12-20T09:00:00+05:30", priceInr: 1000 }), // outside the window
    ]);
    const r = await searchFlights(q, provider, { now: NOW, marker: "m1" });
    expect(r.cheapest?.priceInr).toBe(4200);
    expect(r.exactMatch?.priceInr).toBe(6000);
    expect(r.savingInr).toBe(1800);
    expect(r.cheapest?.notes[0]).toMatch(/1 day later/);
    expect(r.dateGrid).toEqual([
      { date: "2026-12-09", priceInr: null },
      { date: "2026-12-10", priceInr: 6000 },
      { date: "2026-12-11", priceInr: 4200 },
    ]);
    if (r.cheapest?.kind === "single") expect(r.cheapest.fare.bookingUrl).toContain("marker=m1");
  });

  it("searches nearby airports and labels them", async () => {
    const provider = new FakeProvider([fare({ priceInr: 6000 }), fare({ origin: "HDO", priceInr: 3900 })]);
    const r = await searchFlights({ ...q, flexDays: 0, nearbyKm: 75 }, provider, { now: NOW });
    expect(provider.calls).toContain("HDO-BOM-2026-12");
    expect(r.cheapest?.priceInr).toBe(3900);
    expect(r.cheapest?.notes.some((n) => n.startsWith("From HDO"))).toBe(true);
  });

  it("adds self-transfer options through a hub on the way", async () => {
    const provider = new FakeProvider([
      fare({ destination: "MAA", priceInr: 9000 }),
      fare({ destination: "HYD", departureAt: "2026-12-10T06:00:00+05:30", durationMin: 125, priceInr: 3000 }),
      fare({ origin: "HYD", destination: "MAA", departureAt: "2026-12-10T13:00:00+05:30", durationMin: 70, priceInr: 2500 }),
    ]);
    const r = await searchFlights({ ...q, destination: "MAA", flexDays: 0, selfTransfer: true }, provider, { now: NOW });
    expect(r.hubs.map((h) => h.code)).toContain("HYD");
    expect(r.cheapest?.kind).toBe("self-transfer");
    expect(r.cheapest?.priceInr).toBe(5500);
    expect(r.cheapest?.notes.some((n) => n.includes("separate tickets"))).toBe(true);
  });

  it("keeps going when one source request fails", async () => {
    const provider: FareProvider = {
      name: "flaky",
      isSample: false,
      faresForMonth: async () => {
        throw new Error("HTTP 429");
      },
    };
    const r = await searchFlights(q, provider, { now: NOW });
    expect(r.options).toEqual([]);
    expect(r.warnings[0]).toMatch(/HTTP 429/);
  });

  it("rejects bad input", async () => {
    await expect(searchFlights({ ...q, origin: "XXX" }, new FakeProvider([]), { now: NOW })).rejects.toBeInstanceOf(SearchInputError);
    await expect(searchFlights({ ...q, date: "2026-11-01" }, new FakeProvider([]), { now: NOW })).rejects.toThrow(/past/);
  });

  it("works end to end on sample data", async () => {
    const r = await searchFlights({ ...q, flexDays: 3, nearbyKm: 150, selfTransfer: true }, new SampleProvider(), { now: NOW });
    expect(r.options.length).toBeGreaterThan(0);
    expect(r.isSample).toBe(true);
    expect(r.options.map((o) => o.priceInr)).toEqual([...r.options.map((o) => o.priceInr)].sort((a, b) => a - b));
  });
});

describe("queryFromParams", () => {
  it("applies defaults and normalises codes", () => {
    expect(queryFromParams({ from: "del", to: "bom", date: "2026-12-10" })).toEqual({
      origin: "DEL",
      destination: "BOM",
      date: "2026-12-10",
      flexDays: 3,
      nearbyKm: 150,
      selfTransfer: true,
    });
    expect(queryFromParams({ from: "DEL" })).toBeNull();
  });
});
