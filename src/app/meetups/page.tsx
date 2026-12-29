import Link from "next/link";
import { after } from "next/server";
import { notifyDeparted, notifyEnded } from "@/lib/notify";
import { ActivityCard } from "@/components/ActivityCard";
import { BoardFeed } from "@/components/BoardFeed";
import { FeedTabs } from "@/components/FeedTabs";
import { Notice } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { AUTO_DEPART_HOURS, CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { demoCardsFor } from "@/lib/demo";
import { getLang } from "@/lib/i18n";
import { parseList } from "@/lib/json";
import { t, visibleIn } from "@/lib/lang";
import { isProfileComplete } from "@/lib/profile";
import { budgetOverlap } from "@/lib/rules";
import { getAvoidSet } from "@/lib/social";

// 标签栏：前两个回答“在哪儿”（附近 = 线下，线上），后面回答“做什么”（分类，线上线下都显示）
type Tab = "nearby" | "online" | (typeof CATEGORIES)[number]["key"];

export default async function MeetupsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  // 不登录也能逛广场；加入或发起时才要求登录
  const [user, lang] = await Promise.all([getCurrentUser(), getLang()]);
  const L = t(lang);
  // 免费版定时任务每天只跑一次，这里顺带补发结束后的提醒，响应发出后再执行
  after(() => notifyDeparted().then(notifyEnded).catch(console.error));

  const now = new Date();
  const q = (params.q ?? "").trim().slice(0, 40);
  const tab: Tab = (["nearby", "online", ...CATEGORIES.map((c) => c.key)] as string[]).includes(params.tab ?? "") ? (params.tab as Tab) : "nearby";
  const myCuisines = user ? parseList(user.cuisines) : [];
  const myAreas = user ? parseList(user.areas) : [];
  const hardFilter = process.env.MATCH_HARD_FILTER === "true";

  // 两个查询并行，少一次往返
  const [avoid, open] = await Promise.all([
    user ? getAvoidSet(user.id) : Promise.resolve(new Set<string>()),
    db.meetup.findMany({
    where: {
      cancelled: false,
      isPublic: true,
      // 发车后不再出现在广场：手动发车过的、或离开始不到 2 小时的都不显示
      departedAt: null,
      OR: [{ startsAt: null }, { startsAt: { gt: new Date(now.getTime() + AUTO_DEPART_HOURS * 3600000) } }],
      ...(tab === "nearby" ? { isOnline: false } : tab === "online" ? { isOnline: true } : { category: tab }),
      ...(q
        ? {
            AND: [
              {
                OR: [
                  { title: { contains: q, mode: "insensitive" as const } },
                  { restaurant: { contains: q, mode: "insensitive" as const } },
                  { area: { contains: q, mode: "insensitive" as const } },
                  { host: { nickname: { contains: q, mode: "insensitive" as const } } },
                ],
              },
            ],
          }
        : {}),
    },
    include: { host: true, members: { where: { cancelledAt: null }, orderBy: { joinedAt: "asc" }, select: { userId: true, user: { select: { nickname: true, avatarUrl: true } } } } },
    orderBy: { startsAt: "asc" },
    take: 200,
    }),
  ]);

  const score = (m: (typeof open)[number]) =>
    (myAreas.includes(m.area) ? 3 : 0) +
    (m.cuisine && myCuisines.includes(m.cuisine) ? 2 : 0) +
    (user && budgetOverlap({ min: user.budgetMin, max: user.budgetMax }, { min: m.budgetMin, max: m.budgetMax }) ? 2 : 0);

  const mineOf = (m: (typeof open)[number]) =>
    !user ? undefined : m.hostId === user.id ? ("host" as const) : m.members.some((x) => x.userId === user.id) ? ("member" as const) : undefined;

  // 没登录的访客看不到真人照片，只看到昵称首字头像
  const feed = open
    .filter((m) => visibleIn(lang, m))
    // 自己发起或已加入的也留在广场上（带标记），不然发完局首页看不到（Daniel 2026-12-19）
    .filter((m) => mineOf(m) || m.maxSize == null || m.members.length < m.maxSize)
    .filter((m) => !m.members.some((x) => avoid.has(x.userId)))
    .filter((m) => !hardFilter || tab !== "nearby" || myAreas.length === 0 || myAreas.includes(m.area))
    .sort((a, b) => (tab === "nearby" ? score(b) - score(a) : 0) || (a.startsAt?.getTime() ?? Infinity) - (b.startsAt?.getTime() ?? Infinity));

  // 真实帖子 1–5 个：画板排版，下面另起一区放示例；0 个：只有示例区；6 个以上：瀑布流，不放示例（Daniel 2026-12-25）
  const board = !q && feed.length >= 1 && feed.length <= 5;
  const demos =
    !q && feed.length <= 5
      ? demoCardsFor(lang, now).filter((m) => (tab === "nearby" ? !m.isOnline : tab === "online" ? m.isOnline : m.category === tab))
      : [];

  // “线上”相对没那么重要，放在最后（Daniel 2026-12-18）
  const tabs: { key: Tab; label: string }[] = [
    { key: "nearby", label: L.nearby },
    ...CATEGORIES.map((c) => ({ key: c.key, label: c[lang] })),
    { key: "online", label: L.online },
  ];
  const tabHref = (key: Tab, keepQ = true) => {
    const next = new URLSearchParams();
    if (key !== "nearby") next.set("tab", key);
    if (q && keepQ) next.set("q", q);
    const s = next.toString();
    return `/meetups${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <Notice params={params} lang={lang} />
      {user && !isProfileComplete(user) && (
        <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 panel px-4 py-3 text-sm">
          {L.completeProfile}
          <Link href="/profile?need=1" className="font-bold text-chili underline underline-offset-4">{L.completeProfileCta}</Link>
        </p>
      )}

      <FeedTabs tabs={tabs.map((it) => ({ ...it, href: tabHref(it.key) }))} active={tab} label={L.categories}>
        {q && (
          <p className="mb-5 flex items-baseline gap-3 text-sm">
            <span className="font-bold">{L.results(q)}</span>
            <Link href={tabHref(tab, false)} className="text-muted underline underline-offset-4">{L.clearSearch}</Link>
          </p>
        )}

        {board ? (
          <BoardFeed
            lang={lang}
            scope={tab === "nearby" ? L.boardScopeAll : tabs.find((x) => x.key === tab)!.label}
            items={feed.map((m) => ({ mine: mineOf(m), m: { ...m, people: m.members.map((x) => (user ? x.user : { nickname: x.user.nickname, avatarUrl: null })), host: user ? m.host : { ...m.host, avatarUrl: null } } }))}
          />
        ) : feed.length ? (
          <div className="columns-2 gap-3 sm:columns-3 sm:gap-5 xl:columns-4 2xl:columns-5">
            {feed.map((m) => (
              <ActivityCard key={m.id} lang={lang} mine={mineOf(m)} m={{ ...m, people: m.members.map((x) => (user ? x.user : { nickname: x.user.nickname, avatarUrl: null })), host: user ? m.host : { ...m.host, avatarUrl: null } }} />
            ))}
          </div>
        ) : demos.length ? null : (
          <p className="rounded-2xl border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
            {L.empty}{" "}
            <Link href="/meetups/new" className="font-bold text-chili underline underline-offset-4">{L.emptyCta}</Link>
          </p>
        )}

        {demos.length > 0 && (
          <section aria-labelledby="demo-head" className={board ? "mt-12 border-t border-line pt-8" : ""}>
            <h2 id="demo-head" className="text-xl font-black">{L.demoHead}</h2>
            <p className="mb-6 mt-1 text-sm text-muted">{L.demoNote}</p>
            <div className="columns-2 gap-3 sm:columns-3 sm:gap-5 xl:columns-4 2xl:columns-5">
              {demos.map((m) => (
                <ActivityCard key={m.id} lang={lang} m={m} demo />
              ))}
            </div>
          </section>
        )}
      </FeedTabs>
    </div>
  );
}
