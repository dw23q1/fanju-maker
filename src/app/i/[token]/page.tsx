import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";

// 发到微信的短邀请链接
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const m = await db.meetup.findUnique({ where: { inviteToken: token }, select: { id: true } });
  if (!m) notFound();
  redirect(`/meetups/${m.id}?t=${token}`);
}
