import Link from "next/link";
import { categoryOf } from "@/lib/constants";
import type { Lang } from "@/lib/lang";
import { t } from "@/lib/lang";
import { formatCardTime } from "@/lib/time";
import { Icon } from "./Icon";
import { Avatar } from "./ui";

export type CardItem = {
  id: string;
  title: string;
  category: string;
  isOnline: boolean;
  restaurant: string;
  area: string;
  startsAt: Date | null;
  host: { nickname: string | null; avatarUrl: string | null };
  // 已加入的人（含贴主），按加入顺序
  people: { nickname: string | null; avatarUrl: string | null }[];
};

// 封面高度错落，形成瀑布流；按 id 固定，刷新不跳
const RATIOS = ["5 / 4", "1 / 1", "4 / 5"];
const ratioOf = (id: string) => RATIOS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % RATIOS.length];

/** 广场卡片：封面写做什么，下面写在哪、谁发起、谁已经来了（头像叠在一起）。没有照片时用分类色 + 大字自动生成封面。 */
export function ActivityCard({ m, lang }: { m: CardItem; lang: Lang }) {
  const L = t(lang);
  const cat = categoryOf(m.category);
  const shown = m.people.slice(0, 4);
  const more = m.people.length - shown.length;
  return (
    <Link href={`/meetups/${m.id}`} className="group mb-7 block break-inside-avoid">
      <div className="flex flex-col justify-between rounded-2xl p-4" style={{ aspectRatio: ratioOf(m.id), background: cat.tint }}>
        <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#3a3836]">
          <span>{m.startsAt ? formatCardTime(m.startsAt, lang) : L.tbd}</span>
          {m.isOnline && <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-ink">{L.online}</span>}
        </div>
        <p className="line-clamp-3 text-[19px] font-black sm:text-[26px] leading-[1.15] tracking-tight text-ink group-hover:underline">{m.title}</p>
      </div>
      <p className="mx-0.5 mb-2.5 mt-3 flex items-center gap-1 text-[13px] text-muted">
        <Icon name={m.isOnline ? "screen" : "pin"} size={14} stroke={2} className="shrink-0" />
        <span className="min-w-0 truncate">{m.isOnline ? `${L.online} ${m.restaurant}` : m.restaurant}</span>
        <span className="ml-auto max-w-[45%] shrink-0 truncate pl-2">{m.isOnline ? L.onlineAnywhere : m.area}</span>
      </p>
      <div className="mx-0.5 flex items-center gap-2">
        <Avatar name={m.host.nickname ?? "?"} url={m.host.avatarUrl} size={22} />
        <span className="truncate text-[13px] text-[#3a3836]">{m.host.nickname}</span>
        <span className="ml-auto flex shrink-0 items-center" aria-label={L.joined(m.people.length)}>
          {shown.map((p, i) => (
            <span key={i} className="-ml-1.5 rounded-full ring-2 ring-white first:ml-0">
              <Avatar name={p.nickname ?? "?"} url={p.avatarUrl} size={22} />
            </span>
          ))}
          {more > 0 && <span className="-ml-1.5 grid h-[22px] min-w-[22px] place-items-center rounded-full bg-sesame px-1 text-[11px] font-bold text-ink ring-2 ring-white">+{more}</span>}
        </span>
      </div>
    </Link>
  );
}
