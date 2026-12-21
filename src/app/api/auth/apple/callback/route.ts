import { decodeIdToken } from "arctic";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSession, findOrCreateUser } from "@/lib/auth";
import { afterLogin } from "@/lib/profile";
import { apple } from "@/lib/oauth";

type AppleClaims = { sub: string; email?: string };

export async function POST(req: Request) {
  const form = await req.formData();
  const jar = await cookies();
  const a = apple();
  const code = form.get("code");
  const state = form.get("state");
  if (!a || typeof code !== "string" || state !== jar.get("a_state")?.value) {
    return NextResponse.redirect(new URL("/login?error=登录失败，请重试", req.url), 303);
  }
  let profileUser: Awaited<ReturnType<typeof findOrCreateUser>> | null = null;
  try {
    const tokens = await a.validateAuthorizationCode(code);
    const claims = decodeIdToken(tokens.idToken()) as AppleClaims;
    // Apple 只在第一次授权时返回名字
    let nickname: string | null = null;
    const rawUser = form.get("user");
    if (typeof rawUser === "string") {
      try {
        const u = JSON.parse(rawUser) as { name?: { firstName?: string; lastName?: string } };
        nickname = [u.name?.firstName, u.name?.lastName].filter(Boolean).join(" ") || null;
      } catch {}
    }
    const user = await findOrCreateUser({ appleId: claims.sub, email: claims.email, nickname });
    await createSession(user.id);
    profileUser = user;
  } catch {
    return NextResponse.redirect(new URL("/login?error=登录失败，请重试", req.url), 303);
  }
  const next = jar.get("auth_next")?.value ?? "/meetups";
  return NextResponse.redirect(new URL(profileUser ? afterLogin(profileUser, next) : "/meetups", req.url), 303);
}
