import type { ReactNode } from "react";

/** 点的样子：done 做完了 / past 发生过 / now 现在 / next 还没到 / open 还没定 / goal 目标 */
export type DotKind = "done" | "past" | "now" | "next" | "open" | "goal";

const DOTS: Record<DotKind, string> = {
  done: "bg-accent",
  past: "bg-[#aeaeb2]",
  now: "bg-accent ring-4 ring-accent-soft",
  next: "border-2 border-[#aeaeb2] bg-white",
  open: "border-2 border-dashed border-[#aeaeb2] bg-white",
  goal: "border-[3px] border-ink bg-white",
};

/** 履历式时间线的一行：左边日期，中间一根线一个点，右边写做了什么。引导里的预览和“我”页的时间线共用。 */
export function TimelineRow({ date, title, sub, dot, lit, last, children }: {
  date?: string;
  title: ReactNode;
  sub?: ReactNode;
  dot: DotKind;
  /** 往下的线是不是已经走过的 */
  lit?: boolean;
  last?: boolean;
  children?: ReactNode;
}) {
  const strong = dot === "now" || dot === "goal";
  return (
    <li className="relative grid grid-cols-[74px_16px_minmax(0,1fr)] gap-x-3 pb-6 last:pb-0 sm:grid-cols-[84px_16px_minmax(0,1fr)] sm:gap-x-4">
      {!last && <span aria-hidden="true" className={`absolute bottom-[-12px] left-[93px] top-3 w-0.5 sm:left-[107px] ${lit ? "bg-accent" : "bg-line"}`} />}
      <span className={`whitespace-nowrap text-right text-[13px] leading-6 ${strong ? "font-bold text-ink" : "text-muted"}`}>{date}</span>
      <span aria-hidden="true" className="relative grid h-6 place-items-center"><span className={`size-3.5 rounded-full ${DOTS[dot]}`} /></span>
      <div className="min-w-0">
        <div className={`break-words leading-6 ${dot === "open" ? "text-muted" : strong ? "text-[17px] font-bold" : "text-[15px] font-semibold"}`}>{title}</div>
        {sub && <div className="text-[13px] leading-5 text-muted">{sub}</div>}
        {children}
      </div>
    </li>
  );
}
