import Link from "next/link";
import { closeGoal } from "@/app/actions";
import { daysLeft, formatDay, trailPositions } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { SubmitButton } from "./SubmitButton";

export type TrailStop = { id: string; title: string; at: Date; kind: "counted" | "past" | "next" };

const DOT = {
  counted: "bg-accent",
  past: "bg-[#b9b5b1]",
  next: "border-[3px] border-accent bg-white",
} as const;

/** 目标的一句话大标题，“我”页和别人看到的资料页共用。 */
export function GoalLine({ goal, lang, now = new Date() }: { goal: { title: string; deadline: Date }; lang: "zh" | "en"; now?: Date }) {
  return (
    <p className="text-balance break-words text-[28px] font-black leading-[1.2] tracking-tight sm:text-[40px]">
      {ME[lang].goal.by(formatDay(goal.deadline, lang, now))}
      <span className="block">{goal.title}</span>
    </p>
  );
}

/** 目标 + 一条从“定下”到“截止”的路，每个点是一个局。 */
export function GoalTrail({ goal, stops, lang, now = new Date() }: {
  goal: { title: string; deadline: Date; createdAt: Date; visible: boolean };
  stops: TrailStop[];
  lang: "zh" | "en";
  now?: Date;
}) {
  const T = ME[lang].goal;
  const left = daysLeft(goal.deadline, now);
  const [today] = trailPositions(goal.createdAt, goal.deadline, [now]);
  const pos = trailPositions(goal.createdAt, goal.deadline, stops.map((s) => s.at));
  const legend = (["counted", "past", "next"] as const).map((kind) => ({ kind, n: stops.filter((s) => s.kind === kind).length })).filter((x) => x.n > 0);
  return (
    <div>
      <GoalLine goal={goal} lang={lang} now={now} />
      <div className="mt-8">
        <div className="relative mx-2 h-6">
          <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-line" />
          <span className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-accent" style={{ width: `${today}%` }} />
          <ol aria-label={T.trail}>
            {stops.map((s, i) => (
              <li key={s.id} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${pos[i]}%` }}>
                <Link
                  href={`/meetups/${s.id}`}
                  title={`${s.title}\n${formatDay(s.at, lang, now)}`}
                  aria-label={`${s.title}, ${formatDay(s.at, lang, now)}, ${T.dot[s.kind]}`}
                  className={`block size-3.5 rounded-full ring-2 sm:size-[18px] sm:ring-[3px] ring-white transition-transform hover:scale-125 ${DOT[s.kind]}`}
                />
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-1 flex justify-between text-[13px] text-muted">
          <span>{T.start(formatDay(goal.createdAt, lang, now))}</span>
          {left >= 0 && <span className="font-bold text-ink">{T.left(left)}</span>}
        </div>
      </div>
      {left < 0 ? (
        <div className="mt-6">
          <p className="font-bold">{T.expired}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <form action={closeGoal.bind(null, "DONE")}><SubmitButton className="btn">{T.done}</SubmitButton></form>
            <Link href="/me?goal=edit" className="btn-ghost">{T.extend}</Link>
            <form action={closeGoal.bind(null, "DROPPED")}><SubmitButton className="btn-ghost">{T.drop}</SubmitButton></form>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px]">
            {legend.length === 0 && T.none}
            {legend.map(({ kind, n }) => (
              <span key={kind} className="flex items-center gap-2">
                <span aria-hidden="true" className={`size-3 rounded-full ${DOT[kind]}`} />
                {T.legend[kind](n)}
              </span>
            ))}
            {!goal.visible && <span className="text-sm text-muted">{T.hidden}</span>}
          </p>
          <span className="flex items-center gap-5 sm:ml-auto">
            <Link href="/me?goal=edit" className="btn-link">{T.change}</Link>
            <Link href="/meetups/new" className="btn">{T.post}</Link>
          </span>
        </div>
      )}
    </div>
  );
}
