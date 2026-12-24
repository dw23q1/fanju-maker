import Link from "next/link";
import { Avatar } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDay } from "@/lib/goals";
import { getLang } from "@/lib/i18n";
import { ME } from "@/lib/meText";
import { meetupPhase } from "@/lib/rules";
import { getFriendIds } from "@/lib/social";

/** 搭子列表：/friends 页和“我”页的“搭子”分页共用。见面次数多的排前面。 */
export async function FriendsPanel({ user }: { user: { id: string } }) {
  const [ids, lang] = await Promise.all([getFriendIds(user.id), getLang()]);
  const T = ME[lang].friends;
  if (!ids.length) return <p className="panel px-5 py-10 text-[15px] leading-relaxed text-muted sm:px-7">{T.empty}</p>;
  const now = new Date();
  const [friends, shared] = await Promise.all([
    db.user.findMany({
      where: { id: { in: ids } },
      include: { goals: { where: { status: "ACTIVE", visible: true, deadline: { gte: now } }, orderBy: { createdAt: "desc" }, take: 1 } },
    }),
    db.meetup.findMany({
      where: {
        cancelled: false,
        startsAt: { lt: now },
        AND: [
          { members: { some: { userId: user.id, cancelledAt: null } } },
          { members: { some: { userId: { in: ids }, cancelledAt: null } } },
        ],
      },
      include: { members: { where: { cancelledAt: null } } },
      orderBy: { startsAt: "desc" },
    }),
  ]);
  const met = new Map<string, { times: number; at: Date; place: string }>();
  for (const m of shared) {
    if (meetupPhase(m, m.members.length, now) !== "ENDED") continue;
    for (const x of m.members) {
      const seen = met.get(x.userId);
      if (seen) seen.times++;
      else met.set(x.userId, { times: 1, at: m.startsAt!, place: m.restaurant });
    }
  }
  const list = friends.sort((a, b) => (met.get(b.id)?.times ?? 0) - (met.get(a.id)?.times ?? 0));
  const regulars = list.filter((f) => (met.get(f.id)?.times ?? 0) >= 2).slice(0, 3);

  return (
    <>
      {regulars.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 panel px-5 py-4 sm:px-7">
          <p className="min-w-0 flex-1 basis-60 text-[15px]">{T.regulars(regulars.map((f) => f.nickname).join(T.sep))}</p>
          <Link href={`/meetups/new?invite=${regulars.map((f) => f.id).join(",")}`} className="btn shrink-0">{T.regularsCta}</Link>
        </div>
      )}
      <form action="/meetups/new" className="group/list">
        <input type="hidden" name="private" value="1" />
        <ul className="panel px-5 sm:px-7">
          {list.map((f) => {
            const m = met.get(f.id);
            const goal = f.goals[0];
            return (
              <li key={f.id} className="flex items-center gap-4 border-b border-line py-5 last:border-0">
                <input type="checkbox" name="pick" value={f.id} aria-label={T.pick(f.nickname ?? "")} className="size-5 shrink-0 accent-chili" />
                <Link href={`/u/${f.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <Avatar name={f.nickname ?? "?"} url={f.avatarUrl} size={56} />
                  <span className="min-w-0">
                    <span className="block text-[17px] font-bold">{f.nickname}</span>
                    <span className="line-clamp-2 text-[15px] sm:line-clamp-1">{goal ? T.goal(formatDay(goal.deadline, lang), goal.title) : f.bio}</span>
                    {m && <span className="mt-0.5 block truncate text-sm text-muted">{T.met(m.times)}<span className="hidden sm:inline">{lang === "zh" ? "，" : ". "}{T.last(formatDay(m.at, lang), m.place)}</span></span>}
                  </span>
                </Link>
                <Link href={`/meetups/new?invite=${f.id}`} className="btn-ghost shrink-0">{T.invite}</Link>
              </li>
            );
          })}
        </ul>
        {/* 勾了人才出现 */}
        <div className="sticky bottom-20 mt-4 hidden group-has-[:checked]/list:block lg:bottom-4">
          <button className="btn w-full">{T.pickSubmit}</button>
        </div>
      </form>
    </>
  );
}
