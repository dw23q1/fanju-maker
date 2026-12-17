import "server-only";
import { db } from "./db";
import { parseList } from "./json";
import { planMatches, pickArea, pickCuisine, type Candidate } from "./matching";
import { pickRestaurant } from "./restaurants";
import { getAvoidSet } from "./social";
import { formatTime } from "./time";

/** 对某个固定时段跑一次系统凑局。报名或取消时都会触发。 */
export async function runMatching(slot: Date) {
  const requests = await db.matchRequest.findMany({
    where: { slot, meetupId: null },
    include: { user: true },
  });
  const candidates: Candidate[] = requests.map((r) => ({
    requestId: r.id,
    userId: r.userId,
    area: r.area,
    cuisines: parseList(r.user.cuisines),
    budgetMin: r.user.budgetMin,
    budgetMax: r.user.budgetMax,
    ageRange: r.user.ageRange,
    createdAt: r.createdAt,
  }));

  const existing = await db.meetup.findMany({
    where: { mode: "SYSTEM", startsAt: slot, cancelled: false },
    include: { members: { where: { cancelledAt: null } } },
  });

  const ids = new Set([...candidates.map((c) => c.userId), ...existing.flatMap((m) => m.members.map((x) => x.userId))]);
  const avoidMap = new Map<string, Set<string>>();
  for (const id of ids) avoidMap.set(id, await getAvoidSet(id));

  const plan = planMatches(
    candidates,
    existing.map((m) => ({ meetupId: m.id, area: m.area, memberIds: m.members.map((x) => x.userId), cuisine: m.cuisine })),
    {
      hardFilter: process.env.MATCH_HARD_FILTER === "true",
      avoid: (a, b) => Boolean(avoidMap.get(a)?.has(b) || avoidMap.get(b)?.has(a)),
    },
  );

  for (const f of plan.fills) {
    await db.$transaction([
      db.meetupMember.upsert({
        where: { meetupId_userId: { meetupId: f.meetupId, userId: f.userId } },
        create: { meetupId: f.meetupId, userId: f.userId },
        update: { cancelledAt: null, confirmedAt: null },
      }),
      db.matchRequest.update({ where: { id: f.requestId }, data: { meetupId: f.meetupId } }),
    ]);
  }

  for (const group of plan.newGroups) {
    const area = pickArea(group);
    const cuisine = pickCuisine(group);
    const r = pickRestaurant(area, cuisine);
    const budgets = group.flatMap((g) => [g.budgetMin, g.budgetMax]).filter((x): x is number => x != null);
    await db.$transaction(async (tx) => {
      const meetup = await tx.meetup.create({
        data: {
          hostId: group[0].userId,
          mode: "SYSTEM",
          title: `${formatTime(slot)} ${cuisine ?? "约饭"}局`,
          cuisine: cuisine ?? r.cuisine,
          restaurant: r.name,
          address: r.address,
          area: r.area,
          budgetMin: budgets.length ? Math.min(...budgets) : r.budget[0],
          budgetMax: budgets.length ? Math.max(...budgets) : r.budget[1],
          startsAt: slot,
          isPublic: false,
          note: "系统按大家的口味、区域和预算凑的局。",
        },
      });
      for (const g of group) {
        await tx.meetupMember.create({ data: { meetupId: meetup.id, userId: g.userId } });
        await tx.matchRequest.update({ where: { id: g.requestId }, data: { meetupId: meetup.id } });
      }
    });
  }
  return plan;
}
