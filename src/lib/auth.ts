import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { getLang } from "./i18n";
import { isProfileComplete } from "./profile";

const COOKIE = "fj_session";
const SESSION_DAYS = 30;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
export const randomToken = () => randomBytes(24).toString("base64url");

export async function createSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await db.session.create({ data: { id: hash(token), userId, expiresAt } });
  await db.user.update({ where: { id: userId }, data: { lang: await getLang() } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: hash(token) } });
  jar.delete(COOKIE);
}

// 同一次请求里布局和页面都要用，cache 让它只查一次数据库
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: hash(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(next = "/meetups") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** 资料必填才能报名（PRD F1）。 */
export async function requireProfile(next = "/meetups") {
  const user = await requireUser(next);
  if (!isProfileComplete(user)) redirect(`/profile?next=${encodeURIComponent(next)}&need=1`);
  return user;
}

/** 按第三方账号或邮箱找到用户，没有就新建。 */
export async function findOrCreateUser(input: {
  email?: string | null;
  googleId?: string;
  appleId?: string;
  nickname?: string | null;
  avatarUrl?: string | null;
}) {
  const email = input.email?.toLowerCase() ?? null;
  const byProvider = input.googleId
    ? await db.user.findUnique({ where: { googleId: input.googleId } })
    : input.appleId
      ? await db.user.findUnique({ where: { appleId: input.appleId } })
      : null;
  if (byProvider) return byProvider;

  const byEmail = email ? await db.user.findUnique({ where: { email } }) : null;
  if (byEmail) {
    return db.user.update({
      where: { id: byEmail.id },
      data: { googleId: input.googleId ?? undefined, appleId: input.appleId ?? undefined },
    });
  }
  return db.user.create({
    data: {
      email,
      googleId: input.googleId,
      appleId: input.appleId,
      nickname: input.nickname ?? undefined,
      avatarUrl: input.avatarUrl ?? undefined,
    },
  });
}

export function hashToken(token: string) {
  return hash(token);
}

export function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export const devLoginEnabled = () => process.env.ENABLE_DEV_LOGIN === "true";

/** 管理员：邮箱在 ADMIN_EMAILS（逗号分隔）里。 */
export function isAdmin(user: { email: string | null } | null) {
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return Boolean(user?.email && list.includes(user.email.toLowerCase()));
}

export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (!isAdmin(user)) redirect("/meetups?error=" + encodeURIComponent("没有管理权限"));
  return user;
}
