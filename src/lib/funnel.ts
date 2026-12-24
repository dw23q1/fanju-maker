// 新用户漏斗和按注册周的留存。纯函数，不碰数据库。
import { MEAL_DURATION_HOURS } from "./constants";
import { meetupPhase } from "./rules";

const DAY = 86400000;
/** 少于这个人数时，比例只作参考。 */
export const SMALL_SAMPLE = 20;

type User = { id: string; createdAt: Date; profileDone: boolean };
type Meetup = {
  id: string;
  startsAt: Date | null;
  departedAt: Date | null;
  cancelled: boolean;
  members: { userId: string; joinedAt: Date; cancelledAt: Date | null }[];
};
type Rating = { raterId: string; rateeId: string; value: string };
type NoShow = { meetupId: string; reportedId: string };

export type Step = { key: string; label: string; count: number; fromPrev: number | null };
export type Cohort = { week: string; size: number; joined7: number | null; ate30: number | null; again30: number | null };

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);

/** 每人实际吃过的饭局开始时间：已结束、发车时人够、没退出、没被举报缺席。 */
function mealsByUser(meetups: Meetup[], noShows: NoShow[], now: Date) {
  const absent = new Set(noShows.map((n) => `${n.meetupId}:${n.reportedId}`));
  const out = new Map<string, number[]>();
  for (const m of meetups) {
    const active = m.members.filter((x) => !x.cancelledAt);
    if (meetupPhase(m, active.length, now) !== "ENDED") continue;
    for (const x of active) {
      if (absent.has(`${m.id}:${x.userId}`)) continue;
      out.set(x.userId, [...(out.get(x.userId) ?? []), m.startsAt!.getTime()]);
    }
  }
  for (const t of out.values()) t.sort((a, b) => a - b);
  return out;
}

/** 注册 → 资料填完 → 加入过 → 真的吃过 → 有人互选“想再见”。每一步都是上一步的子集。 */
export function funnel(users: User[], meetups: Meetup[], ratings: Rating[], noShows: NoShow[], now = new Date()): Step[] {
  const meals = mealsByUser(meetups, noShows, now);
  const joined = new Set(meetups.flatMap((m) => m.members.map((x) => x.userId)));
  const again = new Set(ratings.filter((r) => r.value === "AGAIN").map((r) => `${r.raterId}>${r.rateeId}`));
  const mutual = new Set([...again].filter((k) => again.has(k.split(">").reverse().join(">"))).map((k) => k.split(">")[0]));

  const tests: [string, string, (u: User) => boolean][] = [
    ["signup", "注册", () => true],
    ["profile", "资料填完", (u) => u.profileDone],
    ["join", "加入或发起过", (u) => joined.has(u.id)],
    ["meal", "真的吃过一次", (u) => meals.has(u.id)],
    ["mutual", "有互相想再见的人", (u) => mutual.has(u.id)],
  ];
  let left = users;
  return tests.map(([key, label, ok], i) => {
    const before = left.length;
    left = left.filter(ok);
    return { key, label, count: left.length, fromPrev: i ? pct(left.length, before) : null };
  });
}

/** 悉尼时间的周一，格式 YYYY-MM-DD。 */
export function sydneyWeek(d: Date) {
  const [y, m, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(d).split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, day));
  utc.setUTCDate(utc.getUTCDate() - ((utc.getUTCDay() + 6) % 7));
  return utc.toISOString().slice(0, 10);
}

/**
 * 按注册周分组：7 天内加入、30 天内吃过、首次吃饭后 30 天内又吃一次。
 * 只有整组人都过完观察期才给数字，否则为 null，避免把“还没到时间”算成流失。
 */
export function cohorts(users: User[], meetups: Meetup[], noShows: NoShow[], now = new Date()): Cohort[] {
  const meals = mealsByUser(meetups, noShows, now);
  const firstJoin = new Map<string, number>();
  for (const m of meetups) for (const x of m.members) firstJoin.set(x.userId, Math.min(firstJoin.get(x.userId) ?? Infinity, x.joinedAt.getTime()));

  const groups = new Map<string, User[]>();
  for (const u of users) groups.set(sydneyWeek(u.createdAt), [...(groups.get(sydneyWeek(u.createdAt)) ?? []), u]);

  // 饭局开始后要等结束才算吃过，观察期相应延长
  const mealLag = MEAL_DURATION_HOURS * 3600000;
  return [...groups].sort(([a], [b]) => (a < b ? 1 : -1)).map(([week, us]) => {
    const seen = (days: number, lag = 0) => us.every((u) => now.getTime() - u.createdAt.getTime() >= days * DAY + lag);
    const ate = us.filter((u) => meals.has(u.id));
    const ripe = ate.length > 0 && ate.every((u) => now.getTime() - meals.get(u.id)![0] >= 30 * DAY + mealLag);
    return {
      week,
      size: us.length,
      joined7: seen(7) ? pct(us.filter((u) => (firstJoin.get(u.id) ?? Infinity) - u.createdAt.getTime() <= 7 * DAY).length, us.length) : null,
      ate30: seen(30, mealLag) ? pct(us.filter((u) => (meals.get(u.id)?.[0] ?? Infinity) - u.createdAt.getTime() <= 30 * DAY).length, us.length) : null,
      again30: ripe ? pct(ate.filter((u) => meals.get(u.id)!.some((t, i, a) => i > 0 && t - a[0] <= 30 * DAY)).length, ate.length) : null,
    };
  });
}
