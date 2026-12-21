import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notifyDeparted, notifyEnded } from "@/lib/notify";
import { runMatching } from "@/lib/runMatching";
import { upcomingSlots } from "@/lib/time";

// Vercel Cron 每天调用一次（Hobby 版最多每天一次），请求头带 Authorization: Bearer $CRON_SECRET
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  await notifyDeparted();
  const ended = await notifyEnded();
  for (const slot of upcomingSlots()) await runMatching(slot);
  // 清理过期的登录凭证
  await db.loginToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return NextResponse.json({ ok: true, endedNotified: ended });
}
