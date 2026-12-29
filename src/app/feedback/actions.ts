"use server";

import { redirect } from "next/navigation";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const fail = (msg: string): never => redirect(`/feedback?error=${encodeURIComponent(msg)}`);
// 不登录也能提，所以限制全站每小时的匿名条数，防止被刷
const ANON_PER_HOUR = 20;
const USER_PER_HOUR = 10;

export async function sendFeedback(formData: FormData) {
  const s = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const body = s("body", 1000);
  // 真人看不到 website 这一栏，填了的是机器人：假装成功，不存
  if (s("website", 100)) redirect("/feedback?feedback=1");
  if (!body) fail("先写点内容再提交");
  const user = await getCurrentUser();
  const recent = await db.feedback.count({ where: { userId: user?.id ?? null, createdAt: { gt: new Date(Date.now() - 3600000) } } });
  if (recent >= (user ? USER_PER_HOUR : ANON_PER_HOUR)) fail("现在反馈太多，请过一小时再试");
  await db.feedback.create({ data: { userId: user?.id ?? null, body, contact: s("contact", 100) || null } });
  redirect("/feedback?feedback=1");
}

export async function markFeedbackDone(id: string) {
  await requireAdmin();
  await db.feedback.update({ where: { id }, data: { doneAt: new Date() } });
  redirect("/admin#feedback");
}
