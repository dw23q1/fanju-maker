import { NextResponse } from "next/server";
import { createSession, findOrCreateUser, hashToken } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  const next = url.searchParams.get("next") ?? "/meetups";
  const row = await db.loginToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.expiresAt < new Date()) {
    return NextResponse.redirect(new URL("/login?error=登录链接已失效，请重新获取", req.url));
  }
  await db.loginToken.delete({ where: { tokenHash: row.tokenHash } });
  const user = await findOrCreateUser({ email: row.email });
  await createSession(user.id);
  return NextResponse.redirect(new URL(next.startsWith("/") && !next.startsWith("//") ? next : "/meetups", req.url));
}
