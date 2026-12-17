import { generateCodeVerifier, generateState } from "arctic";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { google } from "@/lib/oauth";

export async function GET(req: Request) {
  const g = google();
  if (!g) return NextResponse.redirect(new URL("/login?error=Google%20登录还没配置", req.url));
  const state = generateState();
  const verifier = generateCodeVerifier();
  const url = g.createAuthorizationURL(state, verifier, ["openid", "profile", "email"]);
  const jar = await cookies();
  const opts = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 600, secure: process.env.NODE_ENV === "production" };
  jar.set("g_state", state, opts);
  jar.set("g_verifier", verifier, opts);
  jar.set("auth_next", new URL(req.url).searchParams.get("next") ?? "/meetups", opts);
  return NextResponse.redirect(url);
}
