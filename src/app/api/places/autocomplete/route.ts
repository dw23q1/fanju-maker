import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { autocomplete, placesEnabled } from "@/lib/places";

export async function GET(req: Request) {
  if (!placesEnabled()) return NextResponse.json({ enabled: false, suggestions: [] });
  if (!(await getCurrentUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const s = (url.searchParams.get("s") ?? "").slice(0, 64);
  if (q.length < 2 || !s) return NextResponse.json({ enabled: true, suggestions: [] });
  try {
    return NextResponse.json({ enabled: true, suggestions: await autocomplete(q, s) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ enabled: true, suggestions: [] }, { status: 502 });
  }
}
