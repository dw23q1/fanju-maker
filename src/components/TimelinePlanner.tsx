"use client";

import { useEffect, useRef, useState } from "react";
import { savePlan } from "@/app/actions";
import { cleanGoalTitle, GOAL_TITLE_MAX, STAGES, stageLabel } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { MAX_STEPS, suggestGoals, suggestSteps } from "@/lib/plans";
import { SubmitButton } from "./SubmitButton";
import { TimelineRow } from "./TimelineRow";

type Step = { id: number; title: string };
type Past = { key: string; date: string; title: string; sub?: string };

const OPTION = "rounded-xl border border-line bg-white px-4 py-3 text-left text-[15px] font-semibold transition hover:border-accent hover:bg-accent-soft";
const ICON = "grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-sesame hover:text-ink disabled:opacity-25";

/**
 * 一步一问，带用户排出自己的时间线：在哪个阶段 → 想做成什么 → 走到哪一步了 → 看一遍再改。
 * 旁边的时间线跟着回答填满。已有目标但没有步骤时，从第三问开始。
 */
export function TimelinePlanner({ lang, goal, past }: {
  lang: "zh" | "en";
  goal?: { stage: string; title: string; visible: boolean };
  /** 已经发生过的事，排在预览的最前面 */
  past: Past[];
}) {
  const T = ME[lang].plan;
  const first = goal ? 2 : 0;
  const make = (title: string): Step[] => suggestSteps(title, lang).steps.map((s, id) => ({ id, title: s }));
  const [ask, setAsk] = useState(first);
  const [stage, setStage] = useState(goal?.stage ?? "");
  const [title, setTitle] = useState(goal?.title ?? "");
  const [draft, setDraft] = useState("");
  const [steps, setSteps] = useState<Step[]>(() => (goal ? make(goal.title) : []));
  const [current, setCurrent] = useState(0);
  const nextId = useRef(100);

  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [ask]);
  const go = (n: number) => {
    moved.current = true;
    setAsk(n);
  };

  const pickGoal = (raw: string) => {
    const clean = cleanGoalTitle(raw);
    if (!clean) return;
    // 目标没变就保留改过的步骤
    if (clean !== title) {
      setSteps(make(clean));
      setCurrent(0);
    }
    setTitle(clean);
    go(2);
  };
  const move = (i: number, by: number) =>
    setSteps((list) => {
      const next = [...list];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });
  const remove = (i: number) => {
    setSteps((list) => list.filter((_, k) => k !== i));
    if (i < current) setCurrent(current - 1);
  };
  const add = () => setSteps((list) => [...list, { id: nextId.current++, title: "" }]);

  const known = title ? suggestSteps(title, lang).known : true;
  const q = [T.q1, T.q2, T.q3, T.q4][ask];
  const sub = [T.s1, T.s2, known ? T.s3 : T.s3generic, T.s4][ask];

  return (
    <div>
      <div className="flex min-h-6 items-center gap-4 text-sm text-muted">
        <span>{T.count(ask + 1 - first, 4 - first)}</span>
        {ask > first && <button type="button" className="btn-link" onClick={() => go(ask - 1)}>{T.back}</button>}
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-1 text-balance text-[24px] font-black leading-tight tracking-tight outline-none sm:text-[30px]">{q}</h2>
      <p className="mt-2 max-w-[560px] text-[15px] text-muted">{sub}</p>

      {ask < 3 ? (
        <div className="mt-6 grid gap-x-10 gap-y-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            {ask === 0 && (
              <div className="grid gap-2">
                {STAGES.map((s) => (
                  <button key={s.key} type="button" aria-pressed={stage === s.key} className={`${OPTION} aria-pressed:border-accent aria-pressed:bg-accent-soft`} onClick={() => { setStage(s.key); go(1); }}>
                    {T.stages[s.key]}
                  </button>
                ))}
              </div>
            )}
            {ask === 1 && (
              <>
                <div className="grid gap-2">
                  {suggestGoals(stage, lang).map((g) => (
                    <button key={g} type="button" aria-pressed={title === g} className={`${OPTION} aria-pressed:border-accent aria-pressed:bg-accent-soft`} onClick={() => pickGoal(g)}>{T.want(g)}</button>
                  ))}
                </div>
                <form className="mt-5" onSubmit={(e) => { e.preventDefault(); pickGoal(draft); }}>
                  <label htmlFor="own-goal" className="label">{T.own}</label>
                  <div className="flex gap-2">
                    <input id="own-goal" required maxLength={GOAL_TITLE_MAX} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={T.ownPh} className="field min-w-0" />
                    <button className="btn shrink-0">{T.next}</button>
                  </div>
                </form>
              </>
            )}
            {ask === 2 && (
              <div className="grid gap-2">
                {steps.map((s, i) => (
                  <button key={s.id} type="button" className={OPTION} onClick={() => { setCurrent(i); go(3); }}>
                    {s.title}
                    {i === 0 && <span className="ml-2 text-[13px] font-normal text-muted">{T.fromStart}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="min-w-0 border-t border-line pt-7 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-1">
            <ol aria-label={ME[lang].goal.trail}>
              {past.map((p) => <TimelineRow key={p.key} date={p.date} title={p.title} sub={p.sub} dot="past" lit />)}
              {stage
                ? <TimelineRow date={T.now} title={stageLabel(stage, lang)[0].toUpperCase() + stageLabel(stage, lang).slice(1)} dot="now" />
                : <TimelineRow date={T.now} title={T.gapNow} dot="open" />}
              {ask === 2
                ? steps.map((s) => <TimelineRow key={s.id} title={s.title} dot="next" />)
                : <TimelineRow title={T.gapSteps} dot="open" />}
              {title && ask > 0 ? <TimelineRow date={T.goal} title={title} dot="goal" last /> : <TimelineRow date={T.goal} title={T.gapGoal} dot="open" last />}
            </ol>
          </div>
        </div>
      ) : (
        <form action={savePlan} className="mt-6">
          <input type="hidden" name="stage" value={stage} />
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="current" value={current} />
          <ol aria-label={ME[lang].goal.trail}>
            {steps.map((s, i) => (
              <TimelineRow
                key={s.id}
                date={i < current ? T.done : i === current ? T.now : T.later}
                dot={i < current ? "done" : i === current ? "now" : "next"}
                lit={i < current}
                title={
                  <div className="-mt-2 flex flex-wrap items-center gap-0.5 sm:flex-nowrap">
                    <div className="min-w-0 basis-full sm:mr-1 sm:flex-1"><input name="step" value={s.title} maxLength={GOAL_TITLE_MAX} autoFocus={s.id >= 100} placeholder={T.stepPh} aria-label={T.stepN(i + 1)}
                      onChange={(e) => setSteps((list) => list.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); if (i === steps.length - 1 && s.title.trim() && steps.length < MAX_STEPS) add(); } }}
                      className="field font-semibold" /></div>
                    <button type="button" className={ICON} aria-label={T.up(s.title)} disabled={i === 0} onClick={() => move(i, -1)}><Arrow up /></button>
                    <button type="button" className={ICON} aria-label={T.down(s.title)} disabled={i === steps.length - 1} onClick={() => move(i, 1)}><Arrow /></button>
                    <button type="button" className={ICON} aria-label={T.remove(s.title)} disabled={steps.length === 1} onClick={() => remove(i)}><Cross /></button>
                  </div>
                }
              />
            ))}
            {steps.length < MAX_STEPS && (
              <TimelineRow dot="open" title={<button type="button" className="font-semibold text-chili hover:underline" onClick={add}>{T.add}</button>} />
            )}
            <TimelineRow date={T.goal} title={title} dot="goal" last />
          </ol>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
            <SubmitButton className="btn px-6" pendingText={T.saving}>{T.save}</SubmitButton>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" name="visible" defaultChecked={goal?.visible ?? true} className="size-4 accent-chili" />
              {T.visible}
            </label>
          </div>
        </form>
      )}
    </div>
  );
}

const Arrow = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={up ? "M5 12l5-5 5 5" : "M5 8l5 5 5-5"} />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
  </svg>
);
