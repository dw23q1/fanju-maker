import "server-only";
import { appUrl } from "./auth";
import { db } from "./db";
import { sendEmail } from "./email";
import { active, loadMeetup, phaseOf } from "./meetups";
import { formatTime } from "./time";

type Recipient = { email: string | null; emailNotify: boolean; nickname: string | null };

async function sendAll(users: Recipient[], subject: string, lines: (name: string) => string[], link: { href: string; label: string }) {
  for (const u of users) {
    if (!u.email || !u.emailNotify) continue;
    try {
      await sendEmail(u.email, subject, lines(u.nickname ?? "你"), link);
    } catch (e) {
      // 通知失败不影响主流程
      console.error(e);
    }
  }
}

export type NoticeType = "JOINED" | "INVITED" | "FORMED" | "TIME" | "CANCELLED" | "ENDED" | "VOTE";

/** 站内通知：写进数据库，铃铛上出红点。失败不影响主流程。 */
export async function pushInApp(userIds: string[], type: NoticeType, meetupId: string, actorId?: string) {
  const ids = [...new Set(userIds)].filter((id) => id !== actorId);
  if (!ids.length) return;
  try {
    await db.notification.createMany({ data: ids.map((userId) => ({ userId, type, meetupId, actorId: actorId ?? null })) });
  } catch (e) {
    console.error(e);
  }
}

const meetupLink = (id: string, label: string) => ({ href: `${appUrl()}/meetups/${id}`, label });

/** 发车了（手动或开始前 2 小时自动）：通知所有成员。每个局只发一次。 */
export async function notifyIfFormed(meetupId: string) {
  const m = await loadMeetup(meetupId);
  if (!m || m.formedNotifiedAt || phaseOf(m) !== "FORMED") return;
  const claimed = await db.meetup.updateMany({ where: { id: meetupId, formedNotifiedAt: null }, data: { formedNotifiedAt: new Date() } });
  if (!claimed.count) return;
  const manual = Boolean(m.departedAt);
  await pushInApp(active(m.members).map((x) => x.userId), "FORMED", m.id, manual ? m.hostId : undefined);
  await sendAll(
    active(m.members).filter((x) => !manual || x.userId !== m.hostId).map((x) => x.user),
    `发车了：${m.title}`,
    (name) => [
      `${name}，「${m.title}」已经发车，一共 ${active(m.members).length} 人。`,
      `时间：${formatTime(m.startsAt)}，地点：${m.restaurant}（${m.address}）。`,
      "打开页面看看一起去的人。发车后退出会记一次缺席。",
    ],
    meetupLink(m.id, "看看一起去的人"),
  );
}

/** 发起人定了时间：通知成员和被邀请的搭子。 */
export async function notifyTimePicked(meetupId: string) {
  const m = await loadMeetup(meetupId);
  if (!m || !m.startsAt) return;
  const inviteeIds = m.invites.map((i) => i.userId).filter((id) => !active(m.members).some((x) => x.userId === id));
  const invitees = inviteeIds.length ? await db.user.findMany({ where: { id: { in: inviteeIds } } }) : [];
  await pushInApp([...active(m.members).map((x) => x.userId), ...inviteeIds], "TIME", m.id, m.hostId);
  await sendAll(
    [...active(m.members).filter((x) => x.userId !== m.hostId).map((x) => x.user), ...invitees],
    `时间定了：${m.title}`,
    (name) => [`${name}，「${m.title}」定在 ${formatTime(m.startsAt)}，地点 ${m.restaurant}。`],
    meetupLink(m.id, "查看饭局"),
  );
  await notifyIfFormed(meetupId);
}

/** 发起饭局时邀请了搭子。 */
export async function notifyInvited(meetupId: string, userIds: string[]) {
  if (!userIds.length) return;
  const [m, users] = await Promise.all([loadMeetup(meetupId), db.user.findMany({ where: { id: { in: userIds } } })]);
  if (!m) return;
  await pushInApp(userIds, "INVITED", m.id, m.hostId);
  await sendAll(
    users,
    `${m.host.nickname ?? "搭子"} 约你吃饭`,
    (name) => [
      `${name}，${m.host.nickname ?? "你的搭子"} 发起了「${m.title}」，地点 ${m.restaurant}。`,
      m.startsAt ? `时间：${formatTime(m.startsAt)}。` : "时间还在投票，去选一下你方便的时间吧。",
    ],
    meetupLink(m.id, m.startsAt ? "查看饭局" : "去投票"),
  );
}

/** 到了自动发车时间（开始前 2 小时）还没发通知的局，补发“发车了”。 */
export async function notifyDeparted() {
  const soon = new Date(Date.now() + 2 * 3600000);
  const due = await db.meetup.findMany({
    where: { cancelled: false, formedNotifiedAt: null, startsAt: { gt: new Date(), lte: soon } },
    select: { id: true },
  });
  for (const { id } of due) await notifyIfFormed(id);
  return due.length;
}

/** 定时任务：饭局结束后提醒成员选“想不想再见”。 */
export async function notifyEnded() {
  const candidates = await db.meetup.findMany({
    where: { cancelled: false, endedNotifiedAt: null, startsAt: { lt: new Date(), gt: new Date(Date.now() - 7 * 86400000) } },
    select: { id: true },
  });
  let sent = 0;
  for (const { id } of candidates) {
    const m = await loadMeetup(id);
    if (!m || phaseOf(m) !== "ENDED") continue;
    const claimed = await db.meetup.updateMany({ where: { id, endedNotifiedAt: null }, data: { endedNotifiedAt: new Date() } });
    if (!claimed.count) continue;
    await pushInApp(active(m.members).map((x) => x.userId), "ENDED", m.id);
    await sendAll(
      active(m.members).map((x) => x.user),
      `下次还想见到谁？${m.title}`,
      (name) => [
        `${name}，「${m.title}」吃得怎么样？`,
        "花 10 秒选一下下次还想不想见到同桌的人。只有双方都选“想再见”才会成为搭子，你的选择对方永远不会知道。",
      ],
      meetupLink(m.id, "去选"),
    );
    sent++;
  }
  return sent;
}
