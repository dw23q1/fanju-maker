// 纯函数规则：不碰数据库，方便单元测试。
import { AUTO_DEPART_HOURS, MEAL_DURATION_HOURS, MIN_TO_DEPART } from "./constants";

export type Phase =
  | "CANCELLED"
  | "PLANNING" // 时间还在投票
  | "OPEN" // 招募中，还没发车
  | "FORMED" // 已发车：不再出现在广场，别人不能再加入
  | "ENDED" // 已结束，可以选“想不想再见”
  | "FAILED"; // 到了发车时间只有发起人一个人

type PhaseInput = { cancelled: boolean; startsAt: Date | null; departedAt?: Date | null };

/** 发车时间：发起人手动发车的时间，否则是开始前 AUTO_DEPART_HOURS 小时。 */
export function departureTime(m: { startsAt: Date | null; departedAt?: Date | null }): Date | null {
  if (m.departedAt) return m.departedAt;
  return m.startsAt ? new Date(m.startsAt.getTime() - AUTO_DEPART_HOURS * 3600000) : null;
}

export function meetupPhase(m: PhaseInput, activeCount: number, now = new Date()): Phase {
  if (m.cancelled) return "CANCELLED";
  if (!m.startsAt) return "PLANNING";
  if (now < departureTime(m)!) return "OPEN";
  if (activeCount < MIN_TO_DEPART) return "FAILED";
  const end = m.startsAt.getTime() + MEAL_DURATION_HOURS * 3600000;
  return now.getTime() >= end ? "ENDED" : "FORMED";
}

export const PHASE_LABEL: Record<Phase, string> = {
  CANCELLED: "已取消",
  PLANNING: "约时间中",
  OPEN: "招募中",
  FORMED: "已发车",
  ENDED: "已结束",
  FAILED: "没凑成",
};

const PHASE_LABEL_EN: Record<Phase, string> = {
  CANCELLED: "Cancelled",
  PLANNING: "Picking a time",
  OPEN: "Open",
  FORMED: "It's on",
  ENDED: "Ended",
  FAILED: "Didn't happen",
};
export const phaseLabel = (p: Phase, lang: "zh" | "en" = "zh") => (lang === "en" ? PHASE_LABEL_EN : PHASE_LABEL)[p];

/** 饭局开始之后（吃饭进行中或已结束）。 */
export function hasStarted(startsAt: Date | null, now = new Date()) {
  return Boolean(startsAt && now >= startsAt);
}

/** 发车后才退出，记一次缺席（F9）。departure 为发车时间；wasFormed=发车时人数够。 */
export function isLateCancel(departure: Date | null, cancelledAt: Date, wasFormed: boolean) {
  if (!departure || !wasFormed) return false;
  return cancelledAt >= departure;
}

type Rating = { raterId: string; rateeId: string; value: string };

/** 双方都选“想再见”才成为搭子（F7）。返回与 me 互选的用户 id。 */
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
  lang: "zh" | "en" = "zh",
): string[] {
  const out: string[] = [];
  if (a.school && b.school && a.school.trim().toLowerCase() === b.school.trim().toLowerCase()) out.push(lang === "en" ? `same school (${b.school})` : `同校 ${b.school}`);
  if (a.major && b.major && a.major.trim().toLowerCase() === b.major.trim().toLowerCase()) out.push(lang === "en" ? `same major (${b.major})` : `同专业 ${b.major}`);
  for (const t of b.tags) if (a.tags.includes(t)) out.push(t);
  for (const c of b.cuisines) if (a.cuisines.includes(c)) out.push(lang === "en" ? c : `爱吃${c}`);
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
