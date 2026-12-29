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

/** 时间线的一条：一个点，一行标题，一行子标题，没有别的。引导里的预览和“我”页的时间线共用。 */
export function TimelineRow({ title, sub, dot, lit, last, edit, children }: {
  title: ReactNode;
  sub?: ReactNode;
  dot: DotKind;
  /** 往下的线是不是已经走过的 */
  lit?: boolean;
  last?: boolean;
  /** 有编辑内容时，整条可以点开 */
  edit?: { label: string; form: ReactNode };
  children?: ReactNode;
}) {
  const text = (
    <>
      <div className={`break-words text-base leading-6 ${dot === "open" ? "text-muted" : "font-semibold"}`}>{title}</div>
      {sub && <div className="break-words text-sm leading-5 text-muted">{sub}</div>}
    </>
  );
  return (
    <li className="relative grid grid-cols-[16px_minmax(0,1fr)] gap-x-4 pb-6 last:pb-0">
      {!last && <span aria-hidden="true" className={`absolute bottom-[-12px] left-[7px] top-3 w-0.5 ${lit ? "bg-accent" : "bg-line"}`} />}
      <span aria-hidden="true" className="relative grid h-6 place-items-center"><span className={`size-3.5 rounded-full ${DOTS[dot]}`} /></span>
      <div className="min-w-0">
        {edit ? (
          <details className="group/edit">
            <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">{text}</span>
              <span className="shrink-0 text-sm leading-6 text-muted group-hover/edit:text-ink group-hover/edit:underline">{edit.label}</span>
            </summary>
            {edit.form}
          </details>
        ) : text}
        {children}
      </div>
    </li>
  );
}
