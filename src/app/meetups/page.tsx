import Link from "next/link";
import { after } from "next/server";
import { notifyEnded } from "@/lib/notify";
import { ActivityCard } from "@/components/ActivityCard";
import { Notice } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { demoCards } from "@/lib/demo";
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
  const user = await getCurrentUser();
  const lang = await getLang();
  const L = t(lang);
  // 免费版定时任务每天只跑一次，这里顺带补发结束后的提醒，响应发出后再执行
  after(() => notifyEnded().catch(console.error));

  const now = new Date();
  const q = (params.q ?? "").trim().slice(0, 40);
  const tab: Tab = (["nearby", "online", ...CATEGORIES.map((c) => c.key)] as string[]).includes(params.tab ?? "") ? (params.tab as Tab) : "nearby";
  const avoid = user ? await getAvoidSet(user.id) : new Set<string>();
  const myCuisines = user ? parseList(user.cuisines) : [];
  const myAreas = user ? parseList(user.areas) : [];
  const hardFilter = process.env.MATCH_HARD_FILTER === "true";

  const open = await db.meetup.findMany({
    where: {
      cancelled: false,
      isPublic: true,
      ...(user ? { members: { none: { userId: user.id, cancelledAt: null } } } : {}),
      OR: [{ startsAt: null }, { startsAt: { gt: now } }],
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
  });

  const score = (m: (typeof open)[number]) =>
    (myAreas.includes(m.area) ? 3 : 0) +
    (m.cuisine && myCuisines.includes(m.cuisine) ? 2 : 0) +
    (user && budgetOverlap({ min: user.budgetMin, max: user.budgetMax }, { min: m.budgetMin, max: m.budgetMax }) ? 2 : 0);

  // 没登录的访客看不到真人照片，只看到昵称首字头像
  const feed = open
    .filter((m) => visibleIn(lang, m))
    .filter((m) => m.members.length < m.maxSize)
    .filter((m) => !m.members.some((x) => avoid.has(x.userId)))
    .filter((m) => !hardFilter || tab !== "nearby" || myAreas.length === 0 || myAreas.includes(m.area))
    .sort((a, b) => (tab === "nearby" ? score(b) - score(a) : 0) || (a.startsAt?.getTime() ?? Infinity) - (b.startsAt?.getTime() ?? Infinity));

  // 广场完全没有真实帖子时（刚上线），放示例卡片，标“示例”
  const anyReal = feed.length || q ? 1 : await db.meetup.count({ where: { cancelled: false, isPublic: true, OR: [{ startsAt: null }, { startsAt: { gt: now } }] } });
  const demos =
    !anyReal
      ? demoCards(now)
          .filter((m) => visibleIn(lang, m))
          .filter((m) => (tab === "nearby" ? !m.isOnline : tab === "online" ? m.isOnline : m.category === tab))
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
      <Notice params={params} />
      {user && !isProfileComplete(user) && (
        <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-sesame px-4 py-3 text-sm">
          {L.completeProfile}
          <Link href="/profile?need=1" className="font-bold text-chili underline underline-offset-4">{L.completeProfileCta}</Link>
        </p>
      )}

      <nav aria-label={L.categories} className="-mx-5 mb-6 flex gap-1 overflow-x-auto px-5 text-[15px] lg:mx-0 lg:flex-wrap lg:px-0">
        {tabs.map((it) => (
          <Link
            key={it.key}
            href={tabHref(it.key)}
            aria-current={tab === it.key ? "page" : undefined}
            className={`shrink-0 rounded-full px-[18px] py-2 ${tab === it.key ? "bg-sesame font-bold text-ink" : "text-muted hover:text-ink"}`}
          >
            {it.label}
          </Link>
        ))}
      </nav>

      {q && (
        <p className="mb-5 flex items-baseline gap-3 text-sm">
          <span className="font-bold">{L.results(q)}</span>
          <Link href={tabHref(tab, false)} className="text-muted underline underline-offset-4">{L.clearSearch}</Link>
        </p>
      )}

      {feed.length ? (
        <div className="columns-2 gap-5 sm:columns-3 sm:gap-6 xl:columns-4 2xl:columns-5">
          {feed.map((m) => (
            <ActivityCard key={m.id} lang={lang} m={{ ...m, people: m.members.map((x) => (user ? x.user : { nickname: x.user.nickname, avatarUrl: null })), host: user ? m.host : { ...m.host, avatarUrl: null } }} />
          ))}
        </div>
      ) : demos.length ? (
        <>
          <p className="mb-5 text-sm text-muted">
            {L.demoNote}{" "}
            <Link href="/meetups/new" className="font-bold text-chili underline underline-offset-4">{L.emptyCta}</Link>
          </p>
          <div className="columns-2 gap-5 sm:columns-3 sm:gap-6 xl:columns-4 2xl:columns-5">
            {demos.map((m) => (
              <ActivityCard key={m.id} lang={lang} m={m} demo />
            ))}
          </div>
        </>
      ) : (
        <p className="rounded-2xl border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
          {L.empty}{" "}
          <Link href="/meetups/new" className="font-bold text-chili underline underline-offset-4">{L.emptyCta}</Link>
        </p>
      )}
    </div>
  );
}
