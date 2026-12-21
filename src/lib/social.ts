import "server-only";
import { ABSENCE_LIMIT } from "./constants";
import { db } from "./db";
import { parseSlots, slotOf } from "./slots";
import { avoidSet, departureTime, isLateCancel, mutualAgain } from "./rules";
import { MIN_TO_DEPART } from "./constants";

export async function getAvoidSet(userId: string) {
  const [ratings, blocks] = await Promise.all([
    db.rating.findMany({
      where: { value: "NEVER", OR: [{ raterId: userId }, { rateeId: userId }] },
      select: { raterId: true, rateeId: true, value: true },
    }),
    db.block.findMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } }),
  ]);
  return avoidSet(userId, ratings, blocks);
}

/** 饭友：互相“想再见”的人（F7）。 */
export async function getFriendIds(userId: string) {
  const ratings = await db.rating.findMany({
    where: { value: "AGAIN", OR: [{ raterId: userId }, { rateeId: userId }] },
    select: { raterId: true, rateeId: true, value: true },
  });
  const avoid = await getAvoidSet(userId);
  return [...mutualAgain(userId, ratings)].filter((id) => !avoid.has(id));
}

/** 缺席记录（F9）：同桌举报缺席（未被申诉撤销）+ 成局后 24 小时内取消。 */
export async function getAbsences(userId: string) {
  const reports = await db.report.findMany({
    where: { reportedId: userId, kind: "NO_SHOW", status: { not: "DISMISSED" } },
    include: { meetup: true },
    orderBy: { createdAt: "desc" },
  });
  const byMeetup = new Map<string, (typeof reports)[number][]>();
  for (const r of reports) {
    const key = r.meetupId ?? r.id;
    byMeetup.set(key, [...(byMeetup.get(key) ?? []), r]);
  }

  const cancelled = await db.meetupMember.findMany({
    where: { userId, cancelledAt: { not: null } },
    include: { meetup: { include: { members: true } } },
  });
  const lateCancels = cancelled.filter((m) => {
    const othersActive = m.meetup.members.filter((x) => !x.cancelledAt || x.cancelledAt > m.cancelledAt!).length;
    // “人齐再定”的局：最后定的时间不在 TA 加入时勾的时段里，退出不算缺席
    if (m.meetup.flexSlots && m.meetup.startsAt && !parseSlots(m.slots).includes(slotOf(m.meetup.startsAt))) return false;
    return !m.removedAt && isLateCancel(departureTime(m.meetup), m.cancelledAt!, othersActive >= MIN_TO_DEPART);
  });

  return {
    noShows: [...byMeetup.values()].map((rs) => ({
      meetup: rs[0].meetup,
      reportIds: rs.map((r) => r.id),
      appealed: rs.every((r) => r.status === "APPEALED"),
      count: rs.length,
    })),
    lateCancels: lateCancels.map((m) => ({ meetup: m.meetup, cancelledAt: m.cancelledAt! })),
    get total() {
      return this.noShows.length + this.lateCancels.length;
    },
  };
}

export async function isRestricted(userId: string) {
  return (await getAbsences(userId)).total >= ABSENCE_LIMIT;
}
