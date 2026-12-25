import Link from "next/link";
import { Suspense } from "react";
import { appealAbsence, closeGoal, logout } from "@/app/actions";
import { ActivityCard } from "@/components/ActivityCard";
import { FriendsPanel } from "@/components/FriendsPanel";
import { GoalForm } from "@/components/GoalForm";
import { GoalCard, type TrailStop } from "@/components/GoalTrail";
import { History } from "@/components/History";
import { ProfileHead } from "@/components/ProfileHead";
import { LangSwitch } from "@/components/Shell";
import { TimelinePlanner } from "@/components/TimelinePlanner";
import { Notice } from "@/components/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { ABSENCE_LIMIT } from "@/lib/constants";
import { db } from "@/lib/db";
import { againReveal, formatDay, splitPast, stageLabel } from "@/lib/goals";
import { getLang } from "@/lib/i18n";
import { t } from "@/lib/lang";
import { ME } from "@/lib/meText";
import { meetupPhase, phaseLabel } from "@/lib/rules";
import { getAbsences, getFriendIds } from "@/lib/social";

const TABS = ["meetups", "log", "friends"] as const;

export default async function MePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const user = await requireUser("/me");
  const tab = TABS.find((k) => k === params.tab) ?? "meetups";
  const now = new Date();

  const include = {
    host: true,
    members: { where: { cancelledAt: null }, include: { user: true }, orderBy: { joinedAt: "asc" } },
  } as const;
  const [lang, all, invited, goals, friendIds, absences, ratings] = await Promise.all([
    getLang(),
    // 我参加的所有局：接下来的、已经结束的都从这里分
    db.meetup.findMany({
      where: { cancelled: false, members: { some: { userId: user.id, cancelledAt: null } } },
      include,
      orderBy: { startsAt: "asc" },
    }),
    db.meetup.findMany({
      where: {
        cancelled: false,
        invites: { some: { userId: user.id } },
        members: { none: { userId: user.id, cancelledAt: null } },
        OR: [{ startsAt: null }, { startsAt: { gt: now } }],
      },
      include,
      orderBy: { startsAt: "asc" },
    }),
    db.goal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { steps: { orderBy: { createdAt: "asc" } } } }),
    getFriendIds(user.id),
    getAbsences(user.id),
    db.rating.findMany({ where: { OR: [{ raterId: user.id }, { rateeId: user.id }] }, select: { meetupId: true, raterId: true, rateeId: true, value: true } }),
  ]);
  const T = ME[lang];

  const phase = (m: (typeof all)[number]) => meetupPhase(m, m.members.length, now);
  const ended = all.filter((m) => phase(m) === "ENDED").reverse();
  const upcoming = all.filter((m) => phase(m) !== "ENDED" && (!m.startsAt || m.startsAt.getTime() > now.getTime() - 3 * 3600000));
  const mine = (m: (typeof all)[number]) => m.members.find((x) => x.userId === user.id)!;
  const friends = new Set(friendIds);
  const rated = new Set(ratings.filter((r) => r.raterId === user.id).map((r) => r.meetupId));
  const goal = goals.find((g) => g.status === "ACTIVE") ?? null;
  const goalTitle = new Map(goals.map((g) => [g.id, g.title]));
  const again = againReveal(user.id, ratings);

  // 时间线上过去的点：加入、参加过的局、做完的步骤、搞定的目标、定下现在的目标；next 是约好还没开始的局
  const day = (d: Date) => formatDay(d, lang, now);
  const G = T.goal;
  const stopOf = (m: (typeof all)[number], done: boolean): TrailStop => {
    const others = m.members.filter((x) => x.userId !== user.id).map((x) => x.user.nickname ?? T.noName);
    const people = others.length ? G.withPeople(others.slice(0, 2).join(lang === "en" ? ", " : "、"), others.length) : null;
    const counted = done && !!mine(m).goalId;
    return {
      id: m.id, title: m.title, at: m.startsAt!, date: day(m.startsAt!), href: `/meetups/${m.id}`,
      dot: !done ? "next" : counted ? "done" : "past",
      sub: [done ? (counted ? G.counted : null) : G.booked, m.restaurant, people].filter(Boolean).join(lang === "en" ? ", " : "，"),
      note: (done && mine(m).takeaway) || undefined,
    };
  };
  const past: TrailStop[] = [
    { id: "joined", title: G.joined, at: user.createdAt, date: day(user.createdAt), dot: "past" },
    ...ended.filter((m) => m.startsAt).map((m) => stopOf(m, true)),
  ];
  for (const g of goals) {
    const current = g === goal;
    if (current) past.push({ id: g.id, title: G.set, sub: G.setSub(g.title), at: g.createdAt, date: day(g.createdAt), dot: "done" });
    if (g.status === "DONE" && g.closedAt) past.push({ id: g.id, title: g.title, sub: G.reached, at: g.closedAt, date: day(g.closedAt), dot: "done" });
    for (const s of g.steps) {
      if (!s.doneAt) continue;
      // 定目标之前就做完的不知道是哪天，只写“之前”，排在定下目标的前面
      const before = s.doneAt <= g.createdAt;
      past.push({ id: s.id, title: s.title, sub: before ? undefined : G.stepDone, at: before ? new Date(g.createdAt.getTime() - 1) : s.doneAt, date: before ? G.before : day(s.doneAt), dot: "done", step: current ? s : undefined });
    }
  }
  const next = upcoming.filter((m) => m.startsAt && m.startsAt > now && phase(m) !== "FAILED").map((m) => stopOf(m, false));
  const editing = goal && params.goal === "edit";
  // 最近 14 天结束、还没写收获的局，只提醒最近一个
  const toWrite = ended.find((m) => !mine(m).takeaway && now.getTime() - m.startsAt!.getTime() < 14 * 86400000);

  const cards = (list: typeof all) => (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 lg:gap-x-6">
      {list.map((m) => (
        <ActivityCard key={m.id} m={{ ...m, people: m.members.map((x) => x.user) }} lang={lang} tag={phaseLabel(phase(m), lang)} ratio="6 / 5" className="min-w-0" />
      ))}
    </div>
  );

  return (
    <div className="pt-2 lg:pt-4">
      <Notice params={params} lang={lang} />
      <ProfileHead
        user={user}
        noName={T.noName}
        stage={goal ? stageLabel(goal.stage, lang) : undefined}
        actions={
          <>
            <Link href="/profile?next=/me" className="btn-ghost flex-1 sm:flex-none">{T.edit}</Link>
            <Link href={`/u/${user.id}`} className="btn-ghost flex-1 sm:flex-none">{T.seeAsOthers}</Link>
          </>
        }
      >
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-muted">
          <Link href="/me?tab=log" className="hover:text-ink"><b className="mr-1 text-lg text-ink">{ended.length}</b>{T.meetups}</Link>
          <Link href="/me?tab=friends" className="hover:text-ink"><b className="mr-1 text-lg text-ink">{friendIds.length}</b>{T.friendsUnit}</Link>
          {again !== null && <span><b className="mr-1 text-lg text-ink">{again}</b>{T.wantAgain}</span>}
        </p>
      </ProfileHead>

      <section aria-label={T.goal.title} className="panel mb-8 mt-4 p-5 sm:p-7 lg:mb-10">
        {!goal || (!goal.steps.length && !editing) ? (
          <TimelinePlanner
            key={goal?.id ?? "new"}
            lang={lang}
            goal={goal ? { stage: goal.stage, title: goal.title, visible: goal.visible } : undefined}
            past={splitPast(past).recent.slice(-3).map((p) => ({ key: p.id, date: p.date, title: p.title, sub: p.sub }))}
          />
        ) : editing ? (
          <>
            <GoalForm lang={lang} goal={{ stage: goal.stage, title: goal.title, visible: goal.visible }} />
            <form action={closeGoal.bind(null, "DROPPED")} className="mt-6"><button className="btn-link">{T.goal.drop}</button></form>
          </>
        ) : (
          <GoalCard goal={goal} past={past} next={next} lang={lang} now={now} />
        )}
      </section>

      <nav className="mb-6 flex gap-6 border-b border-line text-[15px] lg:gap-8" aria-label={T.mine}>
        {TABS.map((key) => (
          <Link
            key={key}
            href={key === "meetups" ? "/me" : `/me?tab=${key}`}
            scroll={false}
            aria-current={tab === key ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2.5 pt-1.5 ${tab === key ? "border-ink font-bold text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {T.tabs[key]}
          </Link>
        ))}
      </nav>

      {tab === "meetups" && (
        <div className="space-y-10">
          {absences.total >= ABSENCE_LIMIT && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{T.absence.limited(absences.total)}</p>}
          {toWrite && (
            <p className="flex flex-wrap items-center gap-x-5 gap-y-3 panel px-5 py-4 sm:px-7 text-[15px]">
              <span className="min-w-0 flex-1 basis-60">{T.howWas(toWrite.title)}</span>
              <Link href={`/me?tab=log#log-${toWrite.id}`} className="btn-ghost shrink-0">{T.write}</Link>
            </p>
          )}
          {invited.length > 0 && (
            <section>
              <h2 className="mb-4 text-[17px] font-bold">{T.invited}</h2>
              {cards(invited)}
            </section>
          )}
          <section>
            {invited.length > 0 && <h2 className="mb-4 text-[17px] font-bold">{T.upcoming}</h2>}
            {upcoming.length ? (
              cards(upcoming)
            ) : (
              <p className="panel px-5 py-10 text-[15px] text-muted sm:px-7">
                {T.noUpcoming}
                <Link href="/meetups" className="text-chili underline underline-offset-4">{T.browse}</Link>
                {T.or}
                <Link href="/meetups/new" className="text-chili underline underline-offset-4">{T.postOne}</Link>
                {T.period}
              </p>
            )}
          </section>
        </div>
      )}

      {tab === "log" && (
        <>
          <History
            lang={lang}
            showRecord={user.showRecord}
            activeGoal={goal}
            closed={goals.flatMap((g) => (g.closedAt ? [{ id: g.id, title: g.title, status: g.status, closedAt: g.closedAt }] : []))}
            meetups={ended.map((m) => {
              const me = mine(m);
              return {
                id: m.id, title: m.title, category: m.category, place: m.restaurant, at: m.startsAt!, takeaway: me.takeaway,
                goal: me.goalId && goalTitle.has(me.goalId) ? { id: me.goalId, title: goalTitle.get(me.goalId)! } : null,
                pending: !rated.has(m.id),
                people: m.members.filter((x) => x.userId !== user.id).map((x) => ({ id: x.userId, nickname: x.user.nickname, avatarUrl: x.user.avatarUrl, mutual: friends.has(x.userId) })),
              };
            })}
          />
          {/* F9 缺席记录与申诉：没有就不显示 */}
          {absences.total > 0 && (
            <section className="panel mt-8 p-5 sm:p-7">
              <h2 className="mb-3 text-[17px] font-bold">{T.absence.title}</h2>
              <div className="space-y-3 text-[15px]">
                {absences.total >= ABSENCE_LIMIT && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{T.absence.limited(absences.total)}</p>}
                {absences.noShows.map((a) => (
                  <div key={a.reportIds[0]}>
                    <p>{T.absence.noShow(a.meetup?.startsAt ? formatDay(a.meetup.startsAt, lang) : "", a.meetup?.restaurant ?? "", a.count)}</p>
                    {a.appealed ? (
                      <p className="mt-1 text-sm text-muted">{T.absence.appealed}</p>
                    ) : (
                      <form action={appealAbsence} className="mt-2 flex max-w-[560px] gap-2">
                        {a.reportIds.map((id) => <input key={id} type="hidden" name="reportId" value={id} />)}
                        <input name="note" placeholder={T.absence.reason} aria-label={T.absence.reason} className="field text-sm" />
                        <button className="btn-ghost shrink-0">{T.absence.appeal}</button>
                      </form>
                    )}
                  </div>
                ))}
                {absences.lateCancels.map((a) => <p key={a.meetup.id}>{T.absence.late(formatDay(a.cancelledAt, lang), a.meetup.title)}</p>)}
              </div>
            </section>
          )}
        </>
      )}

      {tab === "friends" && <FriendsPanel user={user} />}

      <footer className="mt-16 flex flex-wrap items-center gap-x-6 gap-y-4">
        <span className="lg:hidden">
          <Suspense><LangSwitch lang={lang} label={t(lang).language} /></Suspense>
        </span>
        {isAdmin(user) && <Link href="/admin" className="btn-link">{T.admin}</Link>}
        <form action={logout} className="ml-auto lg:ml-0"><button className="btn-link">{T.logout}</button></form>
      </footer>
    </div>
  );
}
