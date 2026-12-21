import { decodeIdToken } from "arctic";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSession, findOrCreateUser } from "@/lib/auth";
import { afterLogin } from "@/lib/profile";
import { google } from "@/lib/oauth";

type GoogleClaims = { sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string };

export async function GET(req: Request) {
  const url = new URL(req.url);
  const jar = await cookies();
  const g = google();
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const verifier = jar.get("g_verifier")?.value;
  if (!g || !code || !state || state !== jar.get("g_state")?.value || !verifier) {
    return NextResponse.redirect(new URL("/login?error=登录失败，请重试", req.url));
  }
  let profileUser: Awaited<ReturnType<typeof findOrCreateUser>> | null = null;
  try {
    const tokens = await g.validateAuthorizationCode(code, verifier);
    const claims = decodeIdToken(tokens.idToken()) as GoogleClaims;
    const user = await findOrCreateUser({
      googleId: claims.sub,
      email: claims.email_verified ? claims.email : null,
      nickname: claims.name,
      avatarUrl: claims.picture,
    });
    await createSession(user.id);
    profileUser = user;
  } catch {
    return NextResponse.redirect(new URL("/login?error=登录失败，请重试", req.url));
  }
  const next = jar.get("auth_next")?.value ?? "/meetups";
  return NextResponse.redirect(new URL(profileUser ? afterLogin(profileUser, next) : "/meetups", req.url));
}
