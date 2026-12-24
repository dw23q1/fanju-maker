import Link from "next/link";
import { saveTakeaway, setShowRecord } from "@/app/actions";
import { categoryOf } from "@/lib/constants";
import { countByCategory, formatDay, TAKEAWAY_LINES } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { Icon } from "./Icon";
import { SubmitButton } from "./SubmitButton";
import { Avatar } from "./ui";

export type HistoryMeetup = {
  id: string;
  title: string;
  category: string;
  place: string;
  at: Date;
  takeaway: string | null;
  goal: { id: string; title: string } | null;
  /** 还没选“想不想再见” */
  pending: boolean;
  people: { id: string; nickname: string | null; avatarUrl: string | null; mutual: boolean }[];
};
type ClosedGoal = { id: string; title: string; status: string; closedAt: Date };

/** 各分类参加过几次，如“学习 4　吃饭 2”。 */
export function CategoryCounts({ categories, lang }: { categories: string[]; lang: "zh" | "en" }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {countByCategory(categories).map(([key, n]) => {
        const c = categoryOf(key);
        return (
          <li key={key} className="rounded-full px-3 py-1 text-sm text-ink" style={{ background: c.tint }}>
            {c[lang]} <b>{n}</b>
          </li>
        );
      })}
    </ul>
  );
}

/** 局履历：一条时间线，参加过的局和结束的目标按时间排在一起。 */
export function History({ meetups, closed, activeGoal, showRecord, lang }: {
  meetups: HistoryMeetup[];
  closed: ClosedGoal[];
  activeGoal: { id: string; title: string } | null;
  showRecord: boolean;
  lang: "zh" | "en";
}) {
  const T = ME[lang].log;
  const rows = [
    ...meetups.map((m) => ({ at: m.at, meetup: m, goal: null })),
    ...closed.map((g) => ({ at: g.closedAt, meetup: null, goal: g })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  if (!rows.length) return <p className="panel px-5 py-10 text-[15px] leading-relaxed text-muted sm:px-7">{T.empty}</p>;
  return (
    <>
      {meetups.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <CategoryCounts categories={meetups.map((m) => m.category)} lang={lang} />
          <form action={setShowRecord.bind(null, !showRecord)}>
            <button className="btn-link">{showRecord ? T.hide : T.show}</button>
          </form>
          <p className="text-sm text-muted sm:ml-auto">{T.private}</p>
        </div>
      )}
      <ol className="panel px-5 sm:px-7">
        {rows.map((r) =>
          r.goal ? (
            <li key={r.goal.id} className="grid gap-x-8 gap-y-1 border-b border-line py-6 last:border-0 sm:grid-cols-[88px_minmax(0,1fr)]">
              <time className="text-sm text-muted sm:pt-0.5">{formatDay(r.at, lang)}</time>
              <p className={`text-[17px] font-black ${r.goal.status === "DONE" ? "text-chili" : "text-muted"}`}>
                {r.goal.status === "DONE" ? T.goalDone(r.goal.title) : T.goalDropped(r.goal.title)}
              </p>
            </li>
          ) : (
            <Entry key={r.meetup.id} m={r.meetup} activeGoal={activeGoal} lang={lang} />
          ),
        )}
      </ol>
    </>
  );
}

function Entry({ m, activeGoal, lang }: { m: HistoryMeetup; activeGoal: { id: string; title: string } | null; lang: "zh" | "en" }) {
  const T = ME[lang].log;
  // 已经算进某个目标的，保持原来的目标；没算过的才问当前目标
  const goal = m.goal ?? activeGoal;
  const form = (
    <form action={saveTakeaway.bind(null, m.id)} className="mt-3 max-w-[560px] space-y-3">
      <textarea name="takeaway" rows={TAKEAWAY_LINES} maxLength={250} defaultValue={m.takeaway ?? ""} placeholder={T.placeholder} aria-label={T.label} className="field resize-none leading-relaxed" />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <SubmitButton className="btn">{T.save}</SubmitButton>
        {goal && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="goalId" value={goal.id} defaultChecked={Boolean(m.goal) || !m.takeaway} className="size-4 accent-chili" />
            {T.counts(goal.title)}
          </label>
        )}
      </div>
    </form>
  );
  return (
    <li id={`log-${m.id}`} className="grid scroll-mt-24 gap-x-8 gap-y-2 border-b border-line py-6 last:border-0 sm:grid-cols-[88px_minmax(0,1fr)]">
      <time className="text-sm text-muted sm:pt-1">{formatDay(m.at, lang)}</time>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span aria-hidden="true" className="size-3 shrink-0 rounded-[4px]" style={{ background: categoryOf(m.category).tint }} />
          <h3 className="min-w-0 text-[17px] font-bold"><Link href={`/meetups/${m.id}`} className="hover:underline">{m.title}</Link></h3>
          <span className="flex items-center gap-1 text-sm text-muted"><Icon name="pin" size={14} stroke={2} />{m.place}</span>
        </div>
        {m.takeaway && (
          <p className="mt-3 max-w-[560px] whitespace-pre-line text-[15px] leading-[1.8]">{m.takeaway}</p>
        )}
        {m.goal && <p className="mt-2 flex items-center gap-2 text-sm text-chili"><span aria-hidden="true" className="size-2 rounded-full bg-accent" />{T.counted(m.goal.title)}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-sm">
          {m.people.map((p) => (
            <Link key={p.id} href={`/u/${p.id}`} className="flex items-center gap-2 hover:underline">
              <Avatar name={p.nickname ?? "?"} url={p.avatarUrl} size={24} />
              {p.nickname}
              {p.mutual && <span className="text-jade">{T.mutual}</span>}
            </Link>
          ))}
          {m.pending && <Link href={`/meetups/${m.id}`} className="font-semibold text-chili underline underline-offset-4">{T.pending}</Link>}
          <details className="min-w-0 open:basis-full sm:ml-auto">
            <summary className={`cursor-pointer list-none underline underline-offset-4 [&::-webkit-details-marker]:hidden ${m.takeaway ? "text-muted" : "font-semibold text-chili"}`}>{m.takeaway ? T.edit : T.write}</summary>
            {form}
          </details>
        </div>
      </div>
    </li>
  );
}
