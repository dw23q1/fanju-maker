import { generateState } from "arctic";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apple } from "@/lib/oauth";

export async function GET(req: Request) {
  const a = apple();
  if (!a) return NextResponse.redirect(new URL("/login?error=Apple%20登录还没配置", req.url));
  const state = generateState();
  const url = a.createAuthorizationURL(state, ["name", "email"]);
  // 请求 name/email 时 Apple 要求用 form_post 回调
  url.searchParams.set("response_mode", "form_post");
  const jar = await cookies();
  // form_post 是跨站 POST，cookie 需要 SameSite=None
  const opts = { httpOnly: true, sameSite: "none" as const, secure: true, path: "/", maxAge: 600 };
  jar.set("a_state", state, opts);
  jar.set("auth_next", new URL(req.url).searchParams.get("next") ?? "/meetups", opts);
  return NextResponse.redirect(url);
}
