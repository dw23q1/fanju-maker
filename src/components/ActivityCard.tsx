import Link from "next/link";
import { categoryOf } from "@/lib/constants";
import type { Lang } from "@/lib/lang";
import { t } from "@/lib/lang";
import { parseSlots, slotSummary } from "@/lib/slots";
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
  /** “人齐再定”的局：发起人方便的时段 JSON */
  flexSlots?: string | null;
  /** 有封面图时 = 上传时间 */
  coverAt?: Date | null;
  /** 直接给图片地址（发起页的实时预览用） */
  coverSrc?: string | null;
  host: { nickname: string | null; avatarUrl: string | null };
  // 已加入的人（含贴主），按加入顺序
  people: { nickname: string | null; avatarUrl: string | null }[];
};

// 封面高度错落，形成瀑布流；按 id 固定，刷新不跳
// 手机版封面更高：一屏大约看到 4 张卡片，留出呼吸感
const RATIOS = ["5 / 4", "1 / 1", "4 / 5"];
const MOBILE_RATIOS = ["4 / 5", "3 / 4", "2 / 3"];
const indexOf = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % RATIOS.length;

/** 广场卡片：封面写做什么，下面写在哪、谁发起、谁已经来了（头像叠在一起）。没有照片时用分类色 + 大字自动生成封面。 */
export function ActivityCard({ m, lang, demo = false, mine, tag, ratio, titleSize, className = "mb-4 sm:mb-5" }: {
  m: CardItem;
  lang: Lang;
  demo?: boolean;
  mine?: "host" | "member";
  /** 右上角的深色标签，“我”页用来显示进度（招募中、已发车…），代替 mine */
  tag?: string;
  /** 画板排版时指定封面比例和标题字号 */
  ratio?: string;
  titleSize?: number;
  className?: string;
}) {
  const L = t(lang);
  const cat = categoryOf(m.category);
  const shown = m.people.slice(0, 4);
  const more = m.people.length - shown.length;
  const cover = m.coverSrc ?? (m.coverAt ? `/api/cover/${m.id}?v=${new Date(m.coverAt).getTime()}` : null);
  return (
    <Link href={`/meetups/${m.id}`} className={`panel group block break-inside-avoid p-1.5 transition-colors hover:border-muted sm:p-2 ${className}`}>
      <div
        className="cover flex aspect-[var(--ratio-m)] flex-col justify-between rounded-control p-3 sm:p-4 sm:aspect-[var(--ratio)]"
        style={{ "--ratio": ratio ?? RATIOS[indexOf(m.id)], "--ratio-m": ratio ?? MOBILE_RATIOS[indexOf(m.id)], background: cover ? `linear-gradient(180deg, rgba(0,0,0,.28) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 45%, rgba(0,0,0,.62) 100%), center / cover no-repeat url("${cover}"), ${cat.tint}` : cat.tint } as React.CSSProperties}
      >
        <div className={`flex items-center justify-between gap-2 text-[13px] font-medium ${cover ? "text-white" : "text-[#3a3a3c]"}`}>
          <span>{m.startsAt ? formatCardTime(m.startsAt, lang) : m.flexSlots ? slotSummary(parseSlots(m.flexSlots), lang) : L.tbd}</span>
          <span className="flex shrink-0 gap-1.5 whitespace-nowrap">
            {m.isOnline && <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-ink">{L.online}</span>}
            {(tag || mine) && <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-bold text-white">{tag ?? (mine === "host" ? L.mine : L.joinedBadge)}</span>}
            {demo && <span className="rounded-full bg-white/60 px-2.5 py-0.5 text-xs text-[#3a3a3c]">{L.demo}</span>}
          </span>
        </div>
        <p style={titleSize ? { fontSize: titleSize } : undefined} className={`line-clamp-3 text-[17px] font-black leading-[1.15] tracking-tight group-hover:underline sm:text-[26px] ${cover ? "text-white" : "text-ink"}`}>{m.title}</p>
      </div>
      <p className="mx-1.5 mb-2 mt-3 flex items-center gap-1 text-[13px] text-muted">
        <Icon name={m.isOnline ? "screen" : "pin"} size={14} stroke={2} className="shrink-0" />
        <span className="min-w-0 truncate">{m.isOnline ? `${L.online} ${m.restaurant}` : m.restaurant}</span>
        <span className="ml-auto hidden max-w-[45%] shrink-0 truncate pl-2 sm:inline">{m.isOnline ? L.onlineAnywhere : m.area}</span>
      </p>
      <div className="mx-1.5 mb-1.5 flex items-center gap-2">
        <Avatar name={m.host.nickname ?? "?"} url={m.host.avatarUrl} size={22} />
        <span className="truncate text-[13px] text-[#3a3a3c]">{m.host.nickname}</span>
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
