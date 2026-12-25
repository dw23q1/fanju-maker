import Link from "next/link";
import { addStep, closeGoal, editStep } from "@/app/actions";
import { formatDay, GOAL_TITLE_MAX, splitPast } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { suggestSteps } from "@/lib/plans";
import { SubmitButton } from "./SubmitButton";
import { TimelineRow, type DotKind } from "./TimelineRow";

type Lang = "zh" | "en";
type Step = { id: string; title: string; createdAt: Date; doneAt: Date | null };
type Goal = { title: string; visible: boolean; createdAt: Date; steps: Step[] };
/** 时间线上有日期的点。note 是自己写的收获，只在自己的页面上出现。 */
export type TrailStop = { id: string; title: string; at: Date; date: string; dot: DotKind; href?: string; sub?: string; note?: string; step?: Step };

/** 目标的一句话大标题，“我”页和别人看到的资料页共用。 */
export function GoalLine({ goal, lang }: { goal: { title: string }; lang: Lang }) {
  return <p className="text-balance break-words text-[28px] font-black leading-[1.2] tracking-tight sm:text-[40px]">{ME[lang].goal.want(goal.title)}</p>;
}

const postLink = (step: string) => `/meetups/new?title=${encodeURIComponent(step)}`;

/** 目标卡：想做成的事、现阶段这一步、整条时间线。 */
export function GoalCard({ goal, past, next, lang, now }: { goal: Goal; past: TrailStop[]; next: TrailStop[]; lang: Lang; now: Date }) {
  const T = ME[lang].goal;
  const open = goal.steps.filter((s) => !s.doneAt);
  const step = open[0];
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <GoalLine goal={goal} lang={lang} />
        <form action={closeGoal.bind(null, "DONE")}><SubmitButton className="btn-ghost">{T.done}</SubmitButton></form>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <Link href="/me?goal=edit" className="btn-link">{T.change}</Link>
        {!goal.visible && <span>{T.hidden}</span>}
      </p>

      {step ? (
        <div className="mt-6 rounded-xl bg-accent-soft p-5">
          <p className="text-sm font-bold text-chili">{T.step.now}</p>
          <p className="mt-0.5 break-words text-xl font-black sm:text-2xl">{step.title}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <form action={editStep.bind(null, step.id, "done")}><SubmitButton className="btn">{T.step.done}</SubmitButton></form>
            <Link href={postLink(step.title)} className="btn-ghost">{T.step.post}</Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-xl bg-accent-soft p-5">
          <p className="text-xl font-black">{T.step.allDone}</p>
          <p className="mt-1 text-[15px] text-muted">{T.step.allDoneSub}</p>
          <AddStep goal={goal} lang={lang} />
        </div>
      )}

      <div className="mb-6 mt-9 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-bold">{T.trail}</h2>
        <p className="text-sm text-muted">{T.progress(goal.steps.length - open.length, goal.steps.length)}</p>
      </div>
      <Trail goal={goal} open={open} past={past} next={next} lang={lang} now={now} />
    </div>
  );
}

/** 时间线：过去的事、现在这一步、约好的局、接下来的步骤、目标，从上往下。 */
function Trail({ goal, open, past, next, lang, now }: { goal: Goal; open: Step[]; past: TrailStop[]; next: TrailStop[]; lang: Lang; now: Date }) {
  const T = ME[lang].goal;
  const { older, recent } = splitPast(past);
  const row = (s: TrailStop, lit: boolean) => (
    <TimelineRow key={s.id} date={s.date} dot={s.dot} lit={lit} sub={s.step ? undefined : s.sub}
      title={s.href ? <Link href={s.href} className="hover:underline">{s.title}</Link> : s.title}>
      {s.note && <p className="mt-1.5 whitespace-pre-line border-l-2 border-line pl-3 text-sm leading-6 text-ink">{s.note}</p>}
      {s.step && <StepTools step={s.step} lang={lang} lead={s.sub} />}
    </TimelineRow>
  );
  return (
    <>
      {older.length > 0 && (
        <details className="group/older">
          <summary className="mb-6 ml-[114px] cursor-pointer list-none text-sm text-muted underline underline-offset-4 hover:text-ink group-open/older:hidden sm:ml-[132px] [&::-webkit-details-marker]:hidden">{T.more(older.length)}</summary>
          <ol className="pb-6">{older.map((s) => row(s, true))}</ol>
        </details>
      )}
      <ol aria-label={T.trail}>
        {recent.map((s) => row(s, true))}
        {open[0] ? (
          <TimelineRow date={T.step.now} dot="now" title={open[0].title}>
            <StepTools step={open[0]} lang={lang} lead={T.today(formatDay(now, lang, now))} down={open.length > 1} />
          </TimelineRow>
        ) : (
          <TimelineRow date={formatDay(now, lang, now)} dot="now" title={T.todayOnly} />
        )}
        {next.map((s) => row(s, false))}
        {open.slice(1).map((s, i) => (
          <TimelineRow key={s.id} date={i === 0 ? T.then : undefined} dot="next" title={s.title}>
            <StepTools step={s} lang={lang} up down={i < open.length - 2} tick />
          </TimelineRow>
        ))}
        {open.length > 0 && (
          <TimelineRow dot="open" title={
            <details>
              <summary className="cursor-pointer list-none font-semibold text-chili hover:underline [&::-webkit-details-marker]:hidden">{T.step.add}</summary>
              <AddStep goal={goal} lang={lang} />
            </details>
          } />
        )}
        <TimelineRow date={T.end} dot="goal" title={goal.title} last />
      </ol>
    </>
  );
}

const TOOL = "text-[13px] leading-6 text-muted hover:text-ink hover:underline";

function StepOp({ id, op, children }: { id: string; op: "done" | "undo" | "up" | "down" | "delete"; children: string }) {
  return <form action={editStep.bind(null, id, op)}><SubmitButton className={TOOL} pendingText="…">{children}</SubmitButton></form>;
}

/** 一步下面的小操作。没做完的能挪、能打勾；做完的能取消打勾。 */
function StepTools({ step, lang, lead, up, down, tick }: { step: Step; lang: Lang; lead?: string; up?: boolean; down?: boolean; tick?: boolean }) {
  const T = ME[lang].goal.step;
  return (
    <div className="flex flex-wrap items-baseline gap-x-4">
      {lead && <span className="text-[13px] leading-6 text-muted">{lead}</span>}
      {tick && <StepOp id={step.id} op="done">{T.tick}</StepOp>}
      {tick && <Link href={postLink(step.title)} className={TOOL}>{T.postShort}</Link>}
      <details className="group/edit open:basis-full">
        <summary aria-label={`${T.edit} ${step.title}`} className={`${TOOL} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>{T.edit}</summary>
        <form action={editStep.bind(null, step.id, "rename")} className="mt-2 flex max-w-[460px] gap-2">
          <input name="title" required maxLength={GOAL_TITLE_MAX} defaultValue={step.title} aria-label={T.name} className="field min-w-0" />
          <SubmitButton className="btn-ghost shrink-0" pendingText="…">{ME[lang].goal.update}</SubmitButton>
        </form>
        <div className="mt-2 flex flex-wrap gap-x-4">
          {up && <StepOp id={step.id} op="up">{T.up}</StepOp>}
          {down && <StepOp id={step.id} op="down">{T.down}</StepOp>}
          {step.doneAt && <StepOp id={step.id} op="undo">{T.undo}</StepOp>}
          <StepOp id={step.id} op="delete">{T.remove}</StepOp>
        </div>
      </details>
    </div>
  );
}

/** 加一步：现成步骤里还没用上的可以直接点，也可以自己写；之前就做完的事也能补上。 */
function AddStep({ goal, lang }: { goal: Goal; lang: Lang }) {
  const T = ME[lang].goal.step;
  const have = new Set(goal.steps.map((s) => s.title));
  const ideas = suggestSteps(goal.title, lang).steps.filter((s) => !have.has(s)).slice(0, 4);
  return (
    <div className="mt-3 text-[15px] font-normal text-ink">
      {ideas.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {ideas.map((s) => (
            <form key={s} action={addStep}>
              <input type="hidden" name="title" value={s} />
              <SubmitButton className="rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-accent" pendingText="…">{s}</SubmitButton>
            </form>
          ))}
        </div>
      )}
      <form action={addStep} className="flex max-w-[560px] flex-wrap gap-2">
        <div className="min-w-0 flex-1 basis-52"><input name="title" required maxLength={GOAL_TITLE_MAX} placeholder={T.placeholder} aria-label={T.name} className="field" /></div>
        <div className="w-36"><select name="when" aria-label={T.when} className="field"><option value="next">{T.whenNext}</option><option value="before">{T.whenBefore}</option></select></div>
        <SubmitButton className="btn shrink-0" pendingText="…">{T.addButton}</SubmitButton>
      </form>
    </div>
  );
}
