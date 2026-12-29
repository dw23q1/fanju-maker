// 目标卡的纯函数：不碰数据库，方便单元测试。
import { TIME_ZONE } from "./constants";
import { toLocalInput } from "./time";

type Lang = "zh" | "en";

/** 现在的状态。zh 接在“我现在”后面，en 接在“I'm”后面。 */
export const STAGES = [
  { key: "UNI", zh: "大学在读", en: "at university" },
  { key: "PG", zh: "读研", en: "in postgrad study" },
  { key: "JOB", zh: "找工作", en: "looking for work" },
  { key: "WORK", zh: "已工作", en: "working" },
  { key: "FOUNDER", zh: "创业", en: "building a startup" },
] as const;
export const isStage = (key: string) => STAGES.some((s) => s.key === key);
export const stageLabel = (key: string, lang: Lang) => STAGES.find((s) => s.key === key)?.[lang] ?? "";

export const GOAL_TITLE_MAX = 40;
export const STEP_SUB_MAX = 60;
export const TAKEAWAY_LINES = 3;
const DAY = 86400000;

/** 目标接在“想”后面显示：去掉用户自己写的“我想 / 想要”和句末句号。 */
export const cleanGoalTitle = (raw: string) =>
  raw.trim().replace(/^(我?想要?|i want to )\s*/i, "").replace(/[。.]+$/, "").slice(0, GOAL_TITLE_MAX);

/** “3 月 15 日” / “15 Mar”；离现在超过 11 个月才带年份。 */
export function formatDay(d: Date, lang: Lang, now = new Date()): string {
  const far = Math.abs(d.getTime() - now.getTime()) > 334 * DAY;
  if (lang === "en") return new Intl.DateTimeFormat("en-AU", { timeZone: TIME_ZONE, day: "numeric", month: "short", ...(far ? { year: "numeric" } : {}) }).format(d);
  const [y, m, day] = toLocalInput(d).slice(0, 10).split("-").map(Number);
  return `${far ? `${y} 年 ` : ""}${m} 月 ${day} 日`;
}

/** 时间线上直接写出来的过去的点；更早的收在“看更早的”里。 */
export const TIMELINE_PAST = 6;

/** 过去的点按时间排好，分成收起来的和直接显示的。只多出一个时不收，免得点开只有一条。 */
export function splitPast<S extends { at: Date }>(stops: S[]): { older: S[]; recent: S[] } {
  const sorted = [...stops].sort((a, b) => a.at.getTime() - b.at.getTime());
  const cut = sorted.length > TIMELINE_PAST + 1 ? sorted.length - TIMELINE_PAST : 0;
  return { older: sorted.slice(0, cut), recent: sorted.slice(cut) };
}

/** 收获最多三行，每行 80 字，空行去掉；全空返回 null。 */
export function cleanTakeaway(raw: string): string | null {
  const lines = raw.split(/\r?\n/).map((l) => l.trim().slice(0, 80)).filter(Boolean).slice(0, TAKEAWAY_LINES);
  return lines.length ? lines.join("\n") : null;
}

/** 按分类数局，多的在前。 */
export function countByCategory(categories: string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const c of categories) m.set(c, (m.get(c) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
}

export const REVEAL_MIN = 3;
/** 有几个人想再见我。至少 3 个不同的人选过才给数字，否则只见过一两个人时一猜就知道是谁；不够时返回 null。 */
export function againReveal(me: string, ratings: { raterId: string; rateeId: string; value: string }[]): number | null {
  const mine = ratings.filter((r) => r.rateeId === me);
  if (new Set(mine.map((r) => r.raterId)).size < REVEAL_MIN) return null;
  return new Set(mine.filter((r) => r.value === "AGAIN").map((r) => r.raterId)).size;
}
