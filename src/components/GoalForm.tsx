import Link from "next/link";
import { saveGoal } from "@/app/actions";
import { GOAL_TITLE_MAX, STAGES } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { SubmitButton } from "./SubmitButton";

/** 改目标：填空造句，两个空 = 现在的状态、想做成的事。第一次定目标走 TimelinePlanner。 */
export function GoalForm({ lang, goal }: { lang: "zh" | "en"; goal: { stage: string; title: string; visible: boolean } }) {
  const T = ME[lang].goal;
  const blank = "min-w-0 rounded-none border-0 border-b-[3px] border-accent bg-transparent px-1 pb-0.5 font-black text-ink outline-none focus:bg-sesame";
  return (
    <form action={saveGoal}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-4 text-[22px] font-black leading-tight sm:text-[30px]">
        <span>{T.f1}</span>
        <select name="stage" required defaultValue={goal.stage} aria-label={T.stage} className={`${blank} cursor-pointer`}>
          {STAGES.map((s) => <option key={s.key} value={s.key}>{s[lang]}</option>)}
        </select>
        <span>{T.f2}</span>
        <span className="flex min-w-0 basis-full items-baseline">
          <input name="title" required maxLength={GOAL_TITLE_MAX} defaultValue={goal.title} aria-label={T.title} className={`${blank} w-full max-w-[620px]`} />
          <span>{T.f4}</span>
        </span>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <SubmitButton className="btn px-6">{T.update}</SubmitButton>
        <Link href="/me" className="btn-link">{T.cancel}</Link>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="visible" defaultChecked={goal.visible} className="size-4 accent-chili" />
          {T.visible}
        </label>
      </div>
    </form>
  );
}
