import Link from "next/link";
import { closeGoal, finishStep, saveStep } from "@/app/actions";
import { daysLeft, formatDay, GOAL_TITLE_MAX, pickTimeline } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { SubmitButton } from "./SubmitButton";

export type TrailStop = { id: string; title: string; at: Date; kind: "counted" | "past" | "next" | "step" };

/** 目标的一句话大标题，“我”页和别人看到的资料页共用。 */
export function GoalLine({ goal, lang, now = new Date() }: { goal: { title: string; deadline: Date }; lang: "zh" | "en"; now?: Date }) {
  return (
    <p className="text-balance break-words text-[28px] font-black leading-[1.2] tracking-tight sm:text-[40px]">
      {ME[lang].goal.by(formatDay(goal.deadline, lang, now))}
      <span className="block">{goal.title}</span>
    </p>
  );
}

/** 现阶段这一步：没定就填，定了可以改，做完就记到时间线上。 */
function CurrentStep({ step, lang }: { step: { id: string; title: string } | null; lang: "zh" | "en" }) {
  const T = ME[lang].goal.step;
  const form = (
    <form action={saveStep} className="mt-3 flex max-w-[560px] gap-2">
      <input name="title" required maxLength={GOAL_TITLE_MAX} defaultValue={step?.title} placeholder={T.placeholder} aria-label={T.now} className="field min-w-0" />
      <SubmitButton className="btn shrink-0">{step ? ME[lang].goal.update : T.set}</SubmitButton>
    </form>
  );
  if (!step)
    return (
      <div>
        <p className="font-bold">{T.ask}</p>
        {form}
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-sm font-bold text-chili">{T.now}</p>
        <p className="mt-0.5 break-words text-xl font-black sm:text-2xl">{step.title}</p>
      </div>
      <form action={finishStep.bind(null, step.id)}><SubmitButton className="btn-ghost">{T.done}</SubmitButton></form>
      <details className="open:basis-full">
        <summary className="cursor-pointer list-none text-sm text-muted underline underline-offset-4 [&::-webkit-details-marker]:hidden">{T.edit}</summary>
        {form}
      </details>
    </div>
  );
}

type Node = { key: string; date: string; title: string; sub?: string; dot: string; href?: string; past: boolean; strong?: boolean };

/**
 * 时间线：每个点都写明日期、做了什么、算不算进目标。
 * 点按先后等距排，不按天数比例（局常常挤在前几周，按比例就看不清了）。电脑版横排，手机版竖排。
 */
export function GoalTrail({ goal, stops, step, lang, now = new Date() }: {
  goal: { title: string; deadline: Date; createdAt: Date; visible: boolean };
  stops: TrailStop[];
  step: { id: string; title: string } | null;
  lang: "zh" | "en";
  now?: Date;
}) {
  const T = ME[lang].goal;
  const left = daysLeft(goal.deadline, now);
  const { hidden, past, next, later } = pickTimeline(stops, now);
  const day = (d: Date) => formatDay(d, lang, now);
  const DOT = { counted: "bg-accent", past: "bg-[#b9b5b1]", next: "border-[3px] border-accent bg-white", step: "bg-ink" } as const;
  const toNode = (s: TrailStop): Node => ({
    key: s.id, date: day(s.at), title: s.title, sub: T.kind[s.kind], dot: DOT[s.kind], past: s.at <= now,
    href: s.kind === "step" ? undefined : `/meetups/${s.id}`,
  });
  const nodes: Node[] = [
    { key: "set", date: day(goal.createdAt), title: T.set, sub: hidden ? T.more(hidden) : undefined, dot: "bg-accent", past: true },
    ...past.map(toNode),
    ...(left >= 0 ? [{ key: "today", date: day(now), title: T.today, dot: "bg-ink ring-4 ring-sesame", past: false, strong: true }] : []),
    ...next.map(toNode),
    { key: "due", date: day(goal.deadline), title: T.due, sub: later ? T.later(later) : undefined, dot: "border-[3px] border-ink bg-white", past: false, strong: true },
  ];
  // 手机版默认只留最近一个、今天、下一个和截止，其余点“看完整时间线”展开
  const key = new Set([past.at(-1)?.id, "today", next[0]?.id, "due"]);
  // 今天之前的线是橙色，之后是灰色
  const todayAt = left >= 0 ? nodes.findIndex((n) => n.key === "today") : nodes.length - 1;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <GoalLine goal={goal} lang={lang} now={now} />
        {left >= 0 && <p className="text-[17px] font-bold">{T.left(left)}</p>}
      </div>

      {left >= 0 && <div className="mt-8"><CurrentStep step={step} lang={lang} /></div>}

      <div className="group/trail mt-8">
      <ol aria-label={T.trail} className="sm:flex">
        {nodes.map((n, i) => {
          const last = i === nodes.length - 1;
          return (
            <li key={n.key} className={`relative min-w-0 ${key.has(n.key) ? "grid" : "hidden group-has-[:checked]/trail:grid"} grid-cols-[20px_72px_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0 sm:block sm:flex-1 sm:pb-0 sm:pr-3`}>
              {!last && <span aria-hidden="true" className={`absolute left-[9px] top-3 h-full w-0.5 sm:left-2 sm:top-[37px] sm:h-0.5 sm:w-full ${i < todayAt ? "bg-accent" : "bg-line"}`} />}
              <time className={`order-2 whitespace-nowrap text-[13px] leading-6 sm:block ${n.strong ? "font-bold text-ink" : "text-muted"}`}>{n.date}</time>
              <span aria-hidden="true" className="relative order-1 grid size-5 h-6 place-items-center sm:mt-0.5"><span className={`size-3.5 rounded-full ${n.dot}`} /></span>
              <div className="order-3 min-w-0 sm:mt-2">
                {n.href ? (
                  <Link href={n.href} title={n.title} className="line-clamp-2 text-[15px] font-bold leading-6 hover:underline sm:line-clamp-3 sm:text-sm sm:leading-5">{n.title}</Link>
                ) : (
                  <p className="line-clamp-2 text-[15px] font-bold leading-6 sm:line-clamp-3 sm:text-sm sm:leading-5">{n.title}</p>
                )}
                {n.sub && <p className={`text-[13px] leading-5 sm:mt-0.5 ${n.sub === T.kind.counted ? "text-chili" : "text-muted"}`}>{n.sub}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {nodes.some((n) => !key.has(n.key)) && (
        <label className="mt-4 inline-block cursor-pointer text-sm text-muted underline underline-offset-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink sm:hidden">
          <input type="checkbox" className="sr-only" />
          <span className="group-has-[:checked]/trail:hidden">{T.showAll}</span>
          <span className="hidden group-has-[:checked]/trail:inline">{T.showLess}</span>
        </label>
      )}
      </div>

      {left < 0 ? (
        <div className="mt-8">
          <p className="font-bold">{T.expired}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <form action={closeGoal.bind(null, "DONE")}><SubmitButton className="btn">{T.done}</SubmitButton></form>
            <Link href="/me?goal=edit" className="btn-ghost">{T.extend}</Link>
            <form action={closeGoal.bind(null, "DROPPED")}><SubmitButton className="btn-ghost">{T.drop}</SubmitButton></form>
          </div>
        </div>
      ) : (
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link href="/meetups/new" className="btn">{T.post}</Link>
          <Link href="/me?goal=edit" className="btn-link">{T.change}</Link>
          {!goal.visible && <span className="text-sm text-muted">{T.hidden}</span>}
        </div>
      )}
    </div>
  );
}
