import { formatCardTime } from "./time";
import { parseSlots, slotSummary } from "./slots";
import type { Lang } from "./lang";

type Shared = { isOnline: boolean; restaurant: string; startsAt: Date | null; flexSlots: string | null };

export const BRAND: Record<Lang, { name: string; tagline: string }> = {
  zh: { name: "小桌", tagline: "在悉尼约一个有目的的小局" },
  en: { name: "Smalltable", tagline: "Small meetups in Sydney with a purpose" },
};

/** 分享预览上的时间和地点。只用公开信息，不写参加的人。 */
export function shareWhen(m: Shared, lang: Lang): string {
  if (m.startsAt) return formatCardTime(m.startsAt, lang);
  const slots = parseSlots(m.flexSlots);
  if (slots.length) return slotSummary(slots, lang);
  return lang === "en" ? "Voting on a time" : "时间投票中";
}
export const shareWhere = (m: Shared, lang: Lang) => (m.isOnline ? `${lang === "en" ? "Online" : "线上"} · ${m.restaurant}` : m.restaurant);
