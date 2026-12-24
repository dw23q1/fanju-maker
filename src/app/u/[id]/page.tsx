import Link from "next/link";
import { notFound } from "next/navigation";
import { blockUser, reportUser } from "@/app/actions";
import { GoalLine } from "@/components/GoalTrail";
import { CategoryCounts } from "@/components/History";
import { ProfileHead } from "@/components/ProfileHead";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLang } from "@/lib/i18n";
import { parseList } from "@/lib/json";
import { stageLabel } from "@/lib/goals";
import { ME } from "@/lib/meText";
import { commonGround, meetupPhase } from "@/lib/rules";
import { getFriendIds } from "@/lib/social";

/** 别人看到的你。只有自己、和一起发过车的人能打开，和局里的资料卡同一条隐私规则。 */
export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireUser(`/u/${id}`);
  const self = viewer.id === id;
  const now = new Date();
  const [lang, person, theirs, blocked, friendIds] = await Promise.all([
    getLang(),
    db.user.findUnique({
      where: { id },
      include: { goals: { where: { status: "ACTIVE", visible: true, deadline: { gte: now } }, orderBy: { createdAt: "desc" }, take: 1 } },
    }),
    db.meetup.findMany({
      where: { cancelled: false, startsAt: { not: null }, members: { some: { userId: id, cancelledAt: null } } },
      include: { members: { where: { cancelledAt: null }, select: { userId: true } } },
    }),
    self ? 0 : db.block.count({ where: { OR: [{ blockerId: viewer.id, blockedId: id }, { blockerId: id, blockedId: viewer.id }] } }),
    self ? ([] as string[]) : getFriendIds(viewer.id),
  ]);
  if (!person || blocked) notFound();
  const phase = (m: (typeof theirs)[number]) => meetupPhase(m, m.members.length, now);
  const shared = theirs.filter((m) => m.members.some((x) => x.userId === viewer.id) && ["FORMED", "ENDED"].includes(phase(m)));
  if (!self && !shared.length) notFound();

  const T = ME[lang].u;
  const goal = person.goals[0];
  const ended = theirs.filter((m) => phase(m) === "ENDED");
  const together = self ? 0 : shared.filter((m) => phase(m) === "ENDED").length;
  const facts = (u: typeof viewer) => ({ tags: parseList(u.tags), cuisines: parseList(u.cuisines), school: u.school, major: u.major });
  const common = self ? [] : commonGround(facts(viewer), facts(person));

  return (
    <div className="pt-2 lg:pt-4">
      {self && (
        <p className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-sesame px-5 py-3.5 text-[15px]">
          {T.preview}
          <Link href="/me" className="btn-link sm:ml-auto">{T.back}</Link>
        </p>
      )}
      <ProfileHead
        user={person}
        noName={ME[lang].noName}
        stage={goal && stageLabel(goal.stage, lang)}
        actions={friendIds.includes(id) && <Link href={`/meetups/new?invite=${id}`} className="btn flex-1 px-7 sm:flex-none">{T.invite}</Link>}
      >
        {together > 0 && <p className="mt-4 text-[15px]">{T.together(together)}</p>}
        {common.length > 0 && <p className="mt-1 text-[15px] text-jade">{T.common}{lang === "zh" ? "：" : ": "}{common.join(ME[lang].friends.sep)}</p>}
      </ProfileHead>

      {goal && (
        <section aria-label={T.want} className="panel mt-4 p-5 sm:p-7">
          <GoalLine goal={goal} lang={lang} now={now} />
        </section>
      )}

      {person.showRecord && ended.length > 0 && (
        <section className="panel mt-4 p-5 sm:p-7">
          <h2 className="mb-3 text-[17px] font-bold">{T.record(ended.length)}</h2>
          <CategoryCounts categories={ended.map((m) => m.category)} lang={lang} />
        </section>
      )}

      {!self && (
        <details className="mt-10 max-w-[420px]">
          <summary className="cursor-pointer text-sm text-muted">{T.report}</summary>
          <form action={reportUser} className="mt-3 space-y-2">
            <input type="hidden" name="reportedId" value={id} />
            <input type="hidden" name="meetupId" value={shared[0].id} />
            <input name="note" placeholder={T.note} aria-label={T.note} className="field text-sm" />
            <button className="btn-ghost w-full text-red-700">{T.reportBtn}</button>
          </form>
          <form action={blockUser} className="mt-2">
            <input type="hidden" name="blockedId" value={id} />
            <input type="hidden" name="back" value="/me" />
            <button className="btn-ghost w-full">{T.block}</button>
          </form>
        </details>
      )}
    </div>
  );
}
