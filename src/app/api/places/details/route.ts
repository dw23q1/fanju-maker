import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { placeDetail, placesEnabled } from "@/lib/places";

export async function GET(req: Request) {
  if (!placesEnabled()) return NextResponse.json({ error: "disabled" }, { status: 404 });
  if (!(await getCurrentUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  const s = (url.searchParams.get("s") ?? "").slice(0, 64);
  const name = (url.searchParams.get("name") ?? "").slice(0, 60);
  if (!/^[\w-]{10,300}$/.test(id) || !s) return NextResponse.json({ error: "bad request" }, { status: 400 });
  try {
    return NextResponse.json(await placeDetail(id, s, name));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
}
