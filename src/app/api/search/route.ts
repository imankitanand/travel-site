import { NextResponse, type NextRequest } from "next/server";
import { getProvider } from "@/lib/providers";
import { queryFromParams, searchFlights, SearchInputError } from "@/lib/search";

export async function GET(req: NextRequest) {
  const query = queryFromParams(Object.fromEntries(req.nextUrl.searchParams));
  if (!query) return NextResponse.json({ error: "from, to and date are required" }, { status: 400 });
  try {
    const result = await searchFlights(query, getProvider(), { marker: process.env.TRAVELPAYOUTS_MARKER });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof SearchInputError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }
}
