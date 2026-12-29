import Link from "next/link";
import { addStep, closeGoal, editStep } from "@/app/actions";
import { GOAL_TITLE_MAX, splitPast, STEP_SUB_MAX } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { suggestSteps } from "@/lib/plans";
import { SubmitButton } from "./SubmitButton";
import { TimelineRow, type DotKind } from "./TimelineRow";

type Lang = "zh" | "en";
type Step = { id: string; title: string; subtitle: string | null; createdAt: Date; doneAt: Date | null };
type Goal = { title: string; visible: boolean; createdAt: Date; steps: Step[] };
/** 时间线上已经有日期的一条。step 有值时可以点开改。 */
export type TrailStop = { id: string; title: string; sub: string; at: Date; dot: DotKind; href?: string; step?: Step };

/** 目标的一句话大标题，“我”页和别人看到的资料页共用。 */
export function GoalLine({ goal, lang }: { goal: { title: string }; lang: Lang }) {
  return <p className="text-balance break-words text-[28px] font-black leading-[1.2] tracking-tight sm:text-[40px]">{ME[lang].goal.want(goal.title)}</p>;
}

/** 目标卡：标题是目标，子标题是现阶段这一步，下面是时间线。 */
export function GoalCard({ goal, past, next, lang }: { goal: Goal; past: TrailStop[]; next: TrailStop[]; lang: Lang }) {
  const T = ME[lang].goal;
  const open = goal.steps.filter((s) => !s.doneAt);
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <GoalLine goal={goal} lang={lang} />
          <p className="mt-2 text-[17px] text-muted">{open[0] ? T.nowAt(open[0].title) : T.step.allDone}</p>
          {!goal.visible && <p className="mt-1 text-sm text-muted">{T.hidden}</p>}
        </div>
        <div className="flex items-center gap-4 sm:pt-1.5">
          <form action={closeGoal.bind(null, "DONE")}><SubmitButton className="btn-ghost">{T.done}</SubmitButton></form>
          <Link href="/me?goal=edit" className="btn-link">{T.change}</Link>
        </div>
      </div>
      <div className="mt-8"><Trail goal={goal} open={open} past={past} next={next} lang={lang} /></div>
    </div>
  );
}

/** 时间线：过去的事、现在这一步、约好的局、接下来的步骤、目标，从上往下，每条只有标题和子标题。 */
function Trail({ goal, open, past, next, lang }: { goal: Goal; open: Step[]; past: TrailStop[]; next: TrailStop[]; lang: Lang }) {
  const T = ME[lang].goal;
  const { older, recent } = splitPast(past);
  const editOf = (step: Step, up?: boolean, down?: boolean) => ({ label: T.step.edit, form: <StepForm step={step} lang={lang} up={up} down={down} /> });
  const row = (s: TrailStop, lit: boolean) => (
    <TimelineRow key={s.id} dot={s.dot} lit={lit} sub={s.sub} edit={s.step && editOf(s.step)}
      title={s.href ? <Link href={s.href} className="hover:underline">{s.title}</Link> : s.title} />
  );
  return (
    <>
      {older.length > 0 && (
        <details className="group/older">
          <summary className="mb-6 ml-8 cursor-pointer list-none text-sm text-muted underline underline-offset-4 hover:text-ink group-open/older:hidden [&::-webkit-details-marker]:hidden">{T.more(older.length)}</summary>
          <ol className="pb-6">{older.map((s) => row(s, true))}</ol>
        </details>
      )}
      <ol aria-label={T.trail}>
        {recent.map((s) => row(s, true))}
        {open[0] && (
          <TimelineRow dot="now" title={open[0].title} sub={open[0].subtitle ?? T.step.now} edit={editOf(open[0], false, open.length > 1)}>
            <div className="mt-3 flex flex-wrap gap-2">
              <form action={editStep.bind(null, open[0].id, "done")}><SubmitButton className="btn">{T.step.tick}</SubmitButton></form>
              <Link href={postLink(open[0].title)} className="btn-ghost">{T.step.post}</Link>
            </div>
          </TimelineRow>
        )}
        {next.map((s) => row(s, false))}
        {open.slice(1).map((s, i) => (
          <TimelineRow key={s.id} dot="next" title={s.title} sub={s.subtitle} edit={editOf(s, true, i < open.length - 2)} />
        ))}
        <TimelineRow dot="open" title={
          <details open={!open.length}>
            <summary className="cursor-pointer list-none font-semibold text-chili hover:underline [&::-webkit-details-marker]:hidden">{T.step.add}</summary>
            <AddStep goal={goal} lang={lang} />
          </details>
        } />
        <TimelineRow dot="goal" title={goal.title} sub={T.end} last />
      </ol>
    </>
  );
}

const postLink = (step: string) => `/meetups/new?title=${encodeURIComponent(step)}`;
const TOOL = "text-sm leading-6 text-muted hover:text-ink hover:underline";

function StepOp({ id, op, children }: { id: string; op: "done" | "undo" | "up" | "down" | "delete"; children: string }) {
  return <form action={editStep.bind(null, id, op)}><SubmitButton className={TOOL} pendingText="…">{children}</SubmitButton></form>;
}

/** 点开一步：改标题和子标题，下面一排小操作。没做完的能打勾、能挪、能发起局；做完的能取消打勾。 */
function StepForm({ step, lang, up, down }: { step: Step; lang: Lang; up?: boolean; down?: boolean }) {
  const T = ME[lang].goal.step;
  return (
    <div className="mt-3 max-w-[460px] pb-2">
      <form action={editStep.bind(null, step.id, "rename")} className="grid gap-2">
        <input name="title" required maxLength={GOAL_TITLE_MAX} defaultValue={step.title} aria-label={T.name} className="field font-semibold" />
        <input name="subtitle" maxLength={STEP_SUB_MAX} defaultValue={step.subtitle ?? ""} placeholder={T.subPh} aria-label={T.sub} className="field" />
        <div><SubmitButton className="btn" pendingText="…">{ME[lang].goal.update}</SubmitButton></div>
      </form>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-4">
        {step.doneAt ? <StepOp id={step.id} op="undo">{T.undo}</StepOp> : up && <StepOp id={step.id} op="done">{T.tick}</StepOp>}
        {!step.doneAt && up && <Link href={postLink(step.title)} className={TOOL}>{T.post}</Link>}
        {up && <StepOp id={step.id} op="up">{T.up}</StepOp>}
        {down && <StepOp id={step.id} op="down">{T.down}</StepOp>}
        <StepOp id={step.id} op="delete">{T.remove}</StepOp>
      </div>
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
