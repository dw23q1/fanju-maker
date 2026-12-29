import "server-only";
import { appUrl } from "./auth";
import { db } from "./db";
import { sendNotice } from "./email";
import { parseLang, type Lang } from "./lang";
import { active, loadMeetup, phaseOf } from "./meetups";
import { formatCardTime } from "./time";

type Recipient = { email: string | null; emailNotify: boolean; nickname: string | null; lang: string | null };
type Text = { subject: string; lines: string[]; label: string };

/** 每个人按自己上次用的界面语言收邮件，没记录过的用中文。 */
async function sendAll(users: Recipient[], meetupId: string, text: Record<Lang, (name: string) => Text>) {
  for (const u of users) {
    if (!u.email || !u.emailNotify) continue;
    const lang = parseLang(u.lang);
    const { subject, lines, label } = text[lang](u.nickname ?? (lang === "en" ? "Hi" : "你"));
    try {
      await sendNotice(u.email, lang, { subject, lines, link: { href: `${appUrl()}/meetups/${meetupId}`, label } });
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

const place = (m: { isOnline: boolean; restaurant: string; address: string }, lang: Lang) =>
  m.isOnline ? `${lang === "en" ? "online" : "线上"}, ${m.restaurant}` : m.address.startsWith(m.restaurant) ? m.address : `${m.restaurant}, ${m.address}`;

/** 发车了（手动或开始前 2 小时自动）：通知所有成员。每个局只发一次。 */
export async function notifyIfFormed(meetupId: string) {
  const m = await loadMeetup(meetupId);
  if (!m || m.formedNotifiedAt || phaseOf(m) !== "FORMED") return;
  const claimed = await db.meetup.updateMany({ where: { id: meetupId, formedNotifiedAt: null }, data: { formedNotifiedAt: new Date() } });
  if (!claimed.count) return;
  const manual = Boolean(m.departedAt);
  const n = active(m.members).length;
  await pushInApp(active(m.members).map((x) => x.userId), "FORMED", m.id, manual ? m.hostId : undefined);
  await sendAll(
    active(m.members).filter((x) => !manual || x.userId !== m.hostId).map((x) => x.user),
    m.id,
    {
      zh: (name) => ({
        subject: `发车了：${m.title}`,
        lines: [
          `${name}，「${m.title}」已经发车，一共 ${n} 人。`,
          `时间：${formatCardTime(m.startsAt!, "zh")}（悉尼时间），地点：${place(m, "zh")}。`,
          "打开页面看看一起去的人。发车后退出会记一次缺席。",
        ],
        label: "看看一起去的人",
      }),
      en: (name) => ({
        subject: `It's on: ${m.title}`,
        lines: [
          `${name}, “${m.title}” is on, with ${n} people going.`,
          `When: ${formatCardTime(m.startsAt!, "en")} (Sydney time). Where: ${place(m, "en")}.`,
          "Open the page to see who's going. Leaving now counts as an absence.",
        ],
        label: "See who's going",
      }),
    },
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
    m.id,
    {
      zh: (name) => ({ subject: `时间定了：${m.title}`, lines: [`${name}，「${m.title}」定在 ${formatCardTime(m.startsAt!, "zh")}（悉尼时间），地点：${place(m, "zh")}。`], label: "打开看看" }),
      en: (name) => ({ subject: `Time set: ${m.title}`, lines: [`${name}, “${m.title}” is on ${formatCardTime(m.startsAt!, "en")} (Sydney time), ${place(m, "en")}.`], label: "Open the plan" }),
    },
  );
  await notifyIfFormed(meetupId);
}

/** 局取消了：站内和邮件都通知，不然加入的人会白跑一趟。 */
export async function notifyCancelled(meetupId: string) {
  const m = await loadMeetup(meetupId);
  if (!m) return;
  const others = active(m.members).filter((x) => x.userId !== m.hostId);
  await pushInApp(others.map((x) => x.userId), "CANCELLED", m.id, m.hostId);
  await sendAll(others.map((x) => x.user), m.id, {
    zh: (name) => ({
      subject: `取消了：${m.title}`,
      lines: [`${name}，发起人取消了「${m.title}」${m.startsAt ? `，原定 ${formatCardTime(m.startsAt, "zh")}（悉尼时间）` : ""}。不用过去了，也不会记缺席。`],
      label: "打开看看",
    }),
    en: (name) => ({
      subject: `Cancelled: ${m.title}`,
      lines: [`${name}, the host cancelled “${m.title}”${m.startsAt ? `, planned for ${formatCardTime(m.startsAt, "en")} (Sydney time)` : ""}. You don't need to go, and it won't count as an absence.`],
      label: "Open the plan",
    }),
  });
}

/** 发起时邀请了搭子。 */
export async function notifyInvited(meetupId: string, userIds: string[]) {
  if (!userIds.length) return;
  const [m, users] = await Promise.all([loadMeetup(meetupId), db.user.findMany({ where: { id: { in: userIds } } })]);
  if (!m) return;
  await pushInApp(userIds, "INVITED", m.id, m.hostId);
  await sendAll(
    users,
    m.id,
    {
      zh: (name) => ({
        subject: `${m.host.nickname ?? "你的搭子"} 约你：${m.title}`,
        lines: [`${name}，${m.host.nickname ?? "你的搭子"} 发起了「${m.title}」，地点：${place(m, "zh")}。`, m.startsAt ? `时间：${formatCardTime(m.startsAt, "zh")}（悉尼时间）。` : "时间还没定，去选一下你方便的时间吧。"],
        label: m.startsAt ? "打开看看" : "去选时间",
      }),
      en: (name) => ({
        subject: `${m.host.nickname ?? "A friend"} invited you: ${m.title}`,
        lines: [`${name}, ${m.host.nickname ?? "a friend"} posted “${m.title}”, ${place(m, "en")}.`, m.startsAt ? `When: ${formatCardTime(m.startsAt, "en")} (Sydney time).` : "The time isn't set yet. Pick what works for you."],
        label: m.startsAt ? "Open the plan" : "Pick times",
      }),
    },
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

/** 定时任务：局结束后提醒成员选“想不想再见”。 */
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
      m.id,
      {
        zh: (name) => ({
          subject: `下次还想见到谁？${m.title}`,
          lines: [`${name}，「${m.title}」怎么样？`, "花 10 秒选一下下次还想不想见到同桌的人。只有双方都选“想再见”才会成为搭子，你的选择对方不会知道。"],
          label: "去选",
        }),
        en: (name) => ({
          subject: `Who would you like to see again? ${m.title}`,
          lines: [`${name}, how was “${m.title}”?`, "Take 10 seconds to say who you'd like to meet again. You become friends only if you both pick “again”. One-sided choices are never shown."],
          label: "Choose",
        }),
      },
    );
    sent++;
  }
  return sent;
}
