// 目标卡的纯函数：不碰数据库，方便单元测试。
import { TIME_ZONE } from "./constants";
import { parseLocal, toLocalInput } from "./time";

type Lang = "zh" | "en";

/** 阶段。zh 接在“我现在”后面，en 接在“I'm in”后面。 */
export const STAGES = [
  { key: "Y1", zh: "大一", en: "first year" },
  { key: "Y2", zh: "大二", en: "second year" },
  { key: "Y3", zh: "大三以上", en: "third year or above" },
  { key: "PG", zh: "读研", en: "postgrad" },
  { key: "JOB", zh: "找工作", en: "a job search" },
  { key: "WORK", zh: "已工作", en: "full-time work" },
] as const;
export const isStage = (key: string) => STAGES.some((s) => s.key === key);
export const stageLabel = (key: string, lang: Lang) => STAGES.find((s) => s.key === key)?.[lang] ?? "";

export const GOAL_TITLE_MAX = 40;
export const TAKEAWAY_LINES = 3;
const DAY = 86400000;
const MAX_DAYS = 730;

/** YYYY-MM-DD → 悉尼时间当天 23:59；格式不对、日期不存在、已过期或超过两年返回 null。 */
export function parseDeadline(value: string, now = new Date()): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = parseLocal(`${value}T23:59`);
  if (!d || toLocalInput(d).slice(0, 10) !== value) return null;
  return d > now && d.getTime() - now.getTime() <= MAX_DAYS * DAY ? d : null;
}

/** 按悉尼的日历日算还剩几天；今天截止 = 0，过期为负数。 */
export function daysLeft(deadline: Date, now = new Date()): number {
  const day = (d: Date) => Date.parse(`${toLocalInput(d).slice(0, 10)}T00:00:00Z`);
  return Math.round((day(deadline) - day(now)) / DAY);
}

/** “3 月 15 日” / “15 Mar”；离现在超过 11 个月才带年份。 */
export function formatDay(d: Date, lang: Lang, now = new Date()): string {
  const far = Math.abs(d.getTime() - now.getTime()) > 334 * DAY;
  if (lang === "en") return new Intl.DateTimeFormat("en-AU", { timeZone: TIME_ZONE, day: "numeric", month: "short", ...(far ? { year: "numeric" } : {}) }).format(d);
  const [y, m, day] = toLocalInput(d).slice(0, 10).split("-").map(Number);
  return `${far ? `${y} 年 ` : ""}${m} 月 ${day} 日`;
}

/** 从定下目标到截止日之间，各个时刻的位置（0–100）。挨得太近的点往后错开，保证每个都点得到。 */
export function trailPositions(start: Date, end: Date, at: Date[], minGap = 5): number[] {
  // 点很多时缩小间隔，保证放得下
  const gap = Math.min(minGap, 100 / Math.max(1, at.length));
  const span = Math.max(1, end.getTime() - start.getTime());
  const pos = at.map((d) => Math.min(100, Math.max(0, ((d.getTime() - start.getTime()) / span) * 100)));
  for (let i = 1; i < pos.length; i++) pos[i] = Math.max(pos[i], pos[i - 1] + gap);
  // 末尾挤出去的，从右往左推回来
  let limit = 100;
  for (let i = pos.length - 1; i >= 0; i--) {
    pos[i] = Math.max(0, Math.min(pos[i], limit));
    limit = pos[i] - gap;
  }
  return pos;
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
