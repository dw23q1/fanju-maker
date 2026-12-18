import Link from "next/link";
import { after } from "next/server";
import { notifyEnded } from "@/lib/notify";
import { MeetupListItem, type ListItem } from "@/components/MeetupListItem";
import { Empty, Notice, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { AREAS, CUISINES, THEMES } from "@/lib/constants";
import { db } from "@/lib/db";
import { parseList } from "@/lib/json";
import { isProfileComplete } from "@/lib/profile";
import { budgetOverlap, meetupPhase } from "@/lib/rules";
import { getAvoidSet } from "@/lib/social";

const include = { members: { where: { cancelledAt: null }, include: { user: true } } } as const;

export default async function MeetupsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const user = await requireUser("/meetups");
  // 免费版定时任务每天只跑一次，这里顺带补发饭后提醒，响应发出后再执行
  after(() => notifyEnded().catch(console.error));
  const now = new Date();
  const avoid = await getAvoidSet(user.id);
  const myCuisines = parseList(user.cuisines);
  const myAreas = parseList(user.areas);
  const hardFilter = process.env.MATCH_HARD_FILTER === "true";

  const toItem = (m: Awaited<ReturnType<typeof loadList>>[number], badge?: string): ListItem => ({
    ...m,
    count: m.members.length,
    phase: meetupPhase(m, m.members.length, now),
    ages: [...new Set(m.members.map((x) => x.user.ageRange).filter((a): a is string => Boolean(a)))],
    badge,
  });

  const loadList = (where: object) =>
    db.meetup.findMany({ where: { cancelled: false, ...where }, include, orderBy: { startsAt: "asc" }, take: 100 });

  const [mine, invited, open] = await Promise.all([
    loadList({ members: { some: { userId: user.id, cancelledAt: null } }, OR: [{ startsAt: null }, { startsAt: { gt: new Date(now.getTime() - 3 * 3600000) } }] }),
    loadList({ invites: { some: { userId: user.id } }, members: { none: { userId: user.id, cancelledAt: null } }, OR: [{ startsAt: null }, { startsAt: { gt: now } }] }),
    loadList({
      isPublic: true,
      members: { none: { userId: user.id, cancelledAt: null } },
      OR: [{ startsAt: null }, { startsAt: { gt: now } }],
      ...(params.theme ? { theme: params.theme } : {}),
      ...(params.cuisine ? { cuisine: params.cuisine } : {}),
      ...(params.area ? { area: params.area } : {}),
    }),
  ]);

  const maxBudget = Number(params.budget) || null;
  const score = (m: (typeof open)[number]) =>
    (myAreas.includes(m.area) ? 3 : 0) +
    (m.cuisine && myCuisines.includes(m.cuisine) ? 2 : 0) +
    (budgetOverlap({ min: user.budgetMin, max: user.budgetMax }, { min: m.budgetMin, max: m.budgetMax }) ? 2 : 0);

  const discover = open
    .filter((m) => m.members.length < m.maxSize)
    .filter((m) => !m.members.some((x) => avoid.has(x.userId)))
    .filter((m) => !maxBudget || (m.budgetMin ?? 0) <= maxBudget)
    .filter((m) => !hardFilter || (myAreas.length === 0 || myAreas.includes(m.area)))
    .sort((a, b) => score(b) - score(a) || (a.startsAt?.getTime() ?? Infinity) - (b.startsAt?.getTime() ?? Infinity));

  const filterLink = (key: string, value?: string) => {
    const next = new URLSearchParams(Object.entries(params).filter(([k, v]) => v && !["error", "saved"].includes(k)) as [string, string][]);
    if (!value || params[key] === value) next.delete(key);
    else next.set(key, value);
    const q = next.toString();
    return `/meetups${q ? `?${q}` : ""}`;
  };
  const chip = (key: string, value: string) => (
    <Link key={value} href={filterLink(key, value)} className={`chip whitespace-nowrap px-3 py-1 text-sm ${params[key] === value ? "bg-ink text-white" : ""}`}>
      {value}
    </Link>
  );

  return (
    <div>
      <Notice params={params} />
      {!isProfileComplete(user) && (
        <Link href="/profile?need=1" className="card mb-5 block border-chili/40 bg-orange-50">
          <p className="font-semibold">先填资料，才能报名饭局 →</p>
          <p className="text-sm text-muted">昵称、年龄段、一句话介绍、3 个兴趣标签，一分钟搞定。</p>
        </Link>
      )}

      {invited.length > 0 && (
        <Section title="饭友邀请你">
          <div className="space-y-3">{invited.map((m) => <MeetupListItem key={m.id} m={toItem(m, "邀请")} />)}</div>
        </Section>
      )}

      {mine.length > 0 && (
        <Section title="我的饭局">
          <div className="space-y-3">{mine.map((m) => <MeetupListItem key={m.id} m={toItem(m, m.hostId === user.id ? "我发起" : undefined)} />)}</div>
        </Section>
      )}

      <Section title="饭局广场" aside={<Link href="/meetups/new" className="text-sm font-semibold text-chili">发起饭局 →</Link>}>
        <div className="mb-3 space-y-2">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">{THEMES.map((t) => chip("theme", t))}</div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">{CUISINES.map((c) => chip("cuisine", c))}</div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">{AREAS.map((a) => chip("area", a))}</div>
          <div className="flex gap-2">{["30", "50", "80"].map((b) => (
            <Link key={b} href={filterLink("budget", b)} className={`chip px-3 py-1 text-sm ${params.budget === b ? "bg-ink text-white" : ""}`}>人均 ≤ ${b}</Link>
          ))}</div>
        </div>
        {discover.length ? (
          <div className="space-y-3">{discover.map((m) => <MeetupListItem key={m.id} m={toItem(m)} />)}</div>
        ) : (
          <Empty>
            暂时没有符合条件的饭局。<Link href="/meetups/new" className="text-chili underline">自己发起一个</Link>，或者去
            <Link href="/match" className="text-chili underline">报名系统凑局</Link>。
          </Empty>
        )}
        <p className="mt-3 text-xs text-muted">按你的区域、口味和预算排序；成局前只显示人数和年龄段，成局并确认出席后才能看到成员卡片。</p>
      </Section>
    </div>
  );
}
