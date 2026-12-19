// “人齐再定”的局：时间用“每周时段”表示，key = `${星期}-${时段}`，星期 0=周一…6=周日，时段 0=上午 1=下午 2=晚上
import { TIME_ZONE } from "./constants";
import { parseLocal, toLocalInput } from "./time";

export const DAYS = { zh: ["一", "二", "三", "四", "五", "六", "日"], en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] } as const;
export const BANDS = { zh: ["上午", "下午", "晚上"], en: ["morning", "afternoon", "evening"] } as const;
/** 推荐时间用的默认钟点 */
const BAND_HOUR = [10, 14, 19];
export const ALL_SLOTS = Array.from({ length: 21 }, (_, i) => `${i % 7}-${Math.floor(i / 7)}`);

export function parseSlots(raw: unknown): string[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return ALL_SLOTS.filter((k) => list.includes(k));
}

/** 某个时刻落在哪个每周时段（悉尼时间）。 */
export function slotOf(d: Date, timeZone = TIME_ZONE): string {
  const local = toLocalInput(d, timeZone);
  const weekday = (new Date(`${local.slice(0, 10)}T12:00:00Z`).getUTCDay() + 6) % 7;
  const hour = Number(local.slice(11, 13));
  return `${weekday}-${hour < 12 ? 0 : hour < 18 ? 1 : 2}`;
}

/** 卡片和详情页上的简短说明，如“周一至周五晚上”“周三、周六晚上”“周一至周五晚上、周六下午”。时段太散时写“每周 N 个时段”。 */
export function slotSummary(keys: string[], lang: "zh" | "en" = "zh"): string {
  if (!keys.length) return lang === "zh" ? "人齐再定" : "Time TBD";
  const D = DAYS[lang];
  const groups = [0, 1, 2]
    .map((b) => ({ band: BANDS[lang][b], days: keys.filter((k) => k.endsWith(`-${b}`)).map((k) => Number(k.split("-")[0])).sort((x, y) => x - y) }))
    .filter((g) => g.days.length)
    .sort((x, y) => y.days.length - x.days.length);
  if (groups.length > 2) return lang === "zh" ? `每周 ${keys.length} 个时段` : `${keys.length} time slots a week`;
  const part = ({ band, days }: { band: string; days: number[] }) => {
    const contiguous = days.length >= 3 && days.every((d, i) => i === 0 || d === days[i - 1] + 1);
    if (lang === "zh") return contiguous ? `周${D[days[0]]}至周${D[days.at(-1)!]}${band}` : `${days.map((d) => `周${D[d]}`).join("、")}${band}`;
    return contiguous ? `${D[days[0]]}–${D[days.at(-1)!]} ${band}s` : `${days.map((d) => D[d]).join(", ")} ${band}s`;
  };
  return groups.map(part).join(lang === "zh" ? "、" : "; ");
}

/** 这个时段接下来最近的一次（至少 3 小时之后），返回 datetime-local 字符串。 */
export function nextOccurrence(key: string, now = new Date(), timeZone = TIME_ZONE): string {
  const [day, band] = key.split("-").map(Number);
  for (let i = 0; i < 8; i++) {
    const date = toLocalInput(new Date(now.getTime() + i * 86400000), timeZone).slice(0, 10);
    const weekday = (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
    if (weekday !== day) continue;
    const value = `${date}T${String(BAND_HOUR[band]).padStart(2, "0")}:00`;
    if (parseLocal(value, timeZone)!.getTime() > now.getTime() + 3 * 3600000) return value;
  }
  // 今天就是这一天但已经来不及：下周同一天
  const date = toLocalInput(new Date(now.getTime() + 7 * 86400000), timeZone).slice(0, 10);
  return `${date}T${String(BAND_HOUR[band]).padStart(2, "0")}:00`;
}

/** 每个发起人时段有几个人方便（发起人算在内）。 */
export function slotCounts(hostSlots: string[], memberSlots: string[][]): Map<string, number> {
  const counts = new Map(hostSlots.map((k) => [k, 0]));
  for (const list of memberSlots) for (const k of list) if (counts.has(k)) counts.set(k, counts.get(k)! + 1);
  return counts;
}

/** 推荐的发车时间：方便人数最多的时段，人数一样取更近的。 */
export function suggestTimes(hostSlots: string[], memberSlots: string[][], now = new Date(), limit = 2) {
  const counts = slotCounts(hostSlots, memberSlots);
  return hostSlots
    .map((k) => ({ slot: k, count: counts.get(k)!, at: nextOccurrence(k, now) }))
    .sort((a, b) => b.count - a.count || a.at.localeCompare(b.at))
    .slice(0, limit);
}
