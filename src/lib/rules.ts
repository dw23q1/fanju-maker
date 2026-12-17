// 纯函数规则：不碰数据库，方便单元测试。
import { FREE_CANCEL_HOURS, MEAL_DURATION_HOURS } from "./constants";

export type Phase =
  | "CANCELLED"
  | "PLANNING" // 时间还在投票
  | "OPEN" // 还没凑够人
  | "FORMED" // 已成局，等开饭
  | "ENDED" // 已吃完，可以选“想不想再见”
  | "FAILED"; // 到点也没凑够人

export function meetupPhase(
  m: { cancelled: boolean; startsAt: Date | null; minSize: number },
  activeCount: number,
  now = new Date(),
): Phase {
  if (m.cancelled) return "CANCELLED";
  if (!m.startsAt) return "PLANNING";
  const formed = activeCount >= m.minSize;
  if (now < m.startsAt) return formed ? "FORMED" : "OPEN";
  if (!formed) return "FAILED";
  const end = m.startsAt.getTime() + MEAL_DURATION_HOURS * 3600000;
  return now.getTime() >= end ? "ENDED" : "FORMED";
}

export const PHASE_LABEL: Record<Phase, string> = {
  CANCELLED: "已取消",
  PLANNING: "约时间中",
  OPEN: "招募中",
  FORMED: "已成局",
  ENDED: "已结束",
  FAILED: "未成局",
};

/** 饭局开始之后（吃饭进行中或已结束）。 */
export function hasStarted(startsAt: Date | null, now = new Date()) {
  return Boolean(startsAt && now >= startsAt);
}

/** 迟于开局前 24 小时、且已成局时取消，记一次缺席（F9）。 */
export function isLateCancel(startsAt: Date | null, cancelledAt: Date, wasFormed: boolean) {
  if (!startsAt || !wasFormed) return false;
  return startsAt.getTime() - cancelledAt.getTime() < FREE_CANCEL_HOURS * 3600000;
}

type Rating = { raterId: string; rateeId: string; value: string };

/** 双方都选“想再见”才成为饭友（F7）。返回与 me 互选的用户 id。 */
export function mutualAgain(me: string, ratings: Rating[]): Set<string> {
  const iLike = new Set(ratings.filter((r) => r.raterId === me && r.value === "AGAIN").map((r) => r.rateeId));
  const likeMe = new Set(ratings.filter((r) => r.rateeId === me && r.value === "AGAIN").map((r) => r.raterId));
  return new Set([...iLike].filter((id) => likeMe.has(id)));
}

/** 任意一方选了“不想再见”或手动拉黑，就不再排进同一局（F8）。 */
export function avoidSet(
  me: string,
  ratings: Rating[],
  blocks: { blockerId: string; blockedId: string }[],
): Set<string> {
  const out = new Set<string>();
  for (const r of ratings) {
    if (r.value !== "NEVER") continue;
    if (r.raterId === me) out.add(r.rateeId);
    if (r.rateeId === me) out.add(r.raterId);
  }
  for (const b of blocks) {
    if (b.blockerId === me) out.add(b.blockedId);
    if (b.blockedId === me) out.add(b.blockerId);
  }
  return out;
}

/** 两个人的共同点（成员卡片上显示）。 */
export function commonGround(
  a: { tags: string[]; cuisines: string[]; school?: string | null; major?: string | null },
  b: { tags: string[]; cuisines: string[]; school?: string | null; major?: string | null },
): string[] {
  const out: string[] = [];
  if (a.school && b.school && a.school.trim().toLowerCase() === b.school.trim().toLowerCase()) out.push(`同校 ${b.school}`);
  if (a.major && b.major && a.major.trim().toLowerCase() === b.major.trim().toLowerCase()) out.push(`同专业 ${b.major}`);
  for (const t of b.tags) if (a.tags.includes(t)) out.push(t);
  for (const c of b.cuisines) if (a.cuisines.includes(c)) out.push(`爱吃${c}`);
  return out;
}

/** 预算区间是否有交集；任一方没填视为不限。 */
export function budgetOverlap(
  a: { min?: number | null; max?: number | null },
  b: { min?: number | null; max?: number | null },
) {
  const aMin = a.min ?? 0, aMax = a.max ?? Infinity, bMin = b.min ?? 0, bMax = b.max ?? Infinity;
  return aMin <= bMax && bMin <= aMax;
}
