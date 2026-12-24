"use client";

import Link from "next/link";
import { useRef } from "react";
import { saveGoal } from "@/app/actions";
import { GOAL_TITLE_MAX, STAGES } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { SubmitButton } from "./SubmitButton";

/** 填空造句式的目标表单：整张表单就是一句话，两个空 = 现在的状态、想做成的事。 */
export function GoalForm({ lang, goal }: {
  lang: "zh" | "en";
  goal?: { stage: string; title: string; visible: boolean };
}) {
  const T = ME[lang].goal;
  const title = useRef<HTMLInputElement>(null);
  const blank = "min-w-0 rounded-none border-0 border-b-[3px] border-accent bg-transparent px-1 pb-0.5 font-black text-ink outline-none placeholder:text-[#a1a1a6] focus:bg-sesame";
  return (
    <form action={saveGoal}>
      {!goal && (
        <>
          <h2 className="text-[15px] font-bold">{T.ask}</h2>
          <p className="mt-1 text-sm text-muted">{T.askSub}</p>
        </>
      )}
      <div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-4 text-[22px] font-black leading-tight sm:text-[30px]">
        <span>{T.f1}</span>
        <select name="stage" required defaultValue={goal?.stage ?? "UNI"} aria-label={T.stage} className={`${blank} cursor-pointer`}>
          {STAGES.map((s) => <option key={s.key} value={s.key}>{s[lang]}</option>)}
        </select>
        <span>{T.f2}</span>
        <span className="flex min-w-0 basis-full items-baseline">
          <input ref={title} name="title" required maxLength={GOAL_TITLE_MAX} defaultValue={goal?.title} placeholder={T.placeholder} aria-label={T.title} className={`${blank} w-full max-w-[620px]`} />
          <span>{T.f4}</span>
        </span>
      </div>
      {!goal && (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted">
          {T.tryOne}
          {T.examples.map((x) => (
            <button key={x} type="button" className="rounded-full bg-sesame px-3 py-1.5 text-ink hover:bg-line" onClick={() => { if (title.current) { title.current.value = x; title.current.focus(); } }}>{x}</button>
          ))}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <SubmitButton className="btn px-6">{goal ? T.update : T.save}</SubmitButton>
        {goal && <Link href="/me" className="btn-link">{T.cancel}</Link>}
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="visible" defaultChecked={goal?.visible ?? true} className="size-4 accent-chili" />
          {T.visible}
        </label>
      </div>
    </form>
  );
}
