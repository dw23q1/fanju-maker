import { TIME_ZONE } from "./constants";

const fmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TIME_ZONE,
  month: "numeric",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatTime(d: Date | null | undefined): string {
  return d ? fmt.format(d) : "时间待定";
}

const dateOnly = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
export const formatDate = (d: Date) => dateOnly.format(d);

/** 某个时刻在指定时区相对 UTC 的偏移（分钟）。 */
function offsetMinutes(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** 把 <input type="datetime-local"> 的值（悉尼当地时间）转成 Date。 */
export function parseLocal(value: string, timeZone = TIME_ZONE): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let result = guess - offsetMinutes(new Date(guess), timeZone) * 60000;
  // 夏令时边界再校正一次
  result = guess - offsetMinutes(new Date(result), timeZone) * 60000;
  return new Date(result);
}

/** Date → datetime-local 字符串（悉尼当地时间）。 */
export function toLocalInput(d: Date, timeZone = TIME_ZONE): string {
  const local = new Date(d.getTime() + offsetMinutes(d, timeZone) * 60000);
  return local.toISOString().slice(0, 16);
}

/** 系统凑局的固定时段：接下来两周的周五、周六 19:00（集中报名，提高成局率）。 */
export function upcomingSlots(now = new Date(), timeZone = TIME_ZONE): Date[] {
  const slots: Date[] = [];
  for (let i = 0; i < 15; i++) {
    const day = new Date(now.getTime() + i * 86400000);
    const local = toLocalInput(day, timeZone).slice(0, 10);
    const weekday = new Date(`${local}T12:00:00Z`).getUTCDay();
    if (weekday === 5 || weekday === 6) {
      const slot = parseLocal(`${local}T19:00`, timeZone)!;
      if (slot.getTime() > now.getTime() + 3 * 3600000) slots.push(slot);
    }
  }
  return slots;
}

const cardFmt = {
  zh: new Intl.DateTimeFormat("zh-CN", { timeZone: TIME_ZONE, month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }),
  en: new Intl.DateTimeFormat("en-AU", { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }),
};
/** 卡片封面上的时间，按界面语言显示。 */
export function formatCardTime(d: Date, lang: "zh" | "en") {
  if (lang === "en") return cardFmt.en.format(d);
  const p = Object.fromEntries(cardFmt.zh.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.month}/${p.day} ${p.weekday} ${p.hour}:${p.minute}`;
}
