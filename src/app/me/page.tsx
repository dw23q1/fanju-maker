import Link from "next/link";
import { appealAbsence, logout } from "@/app/actions";
import { Suspense } from "react";
import { MeetupListItem, type ListItem } from "@/components/MeetupListItem";
import { FriendsPanel } from "@/components/FriendsPanel";
import { LangSwitch } from "@/components/Shell";
import { Avatar, Empty, Notice, Section } from "@/components/ui";
import { getLang } from "@/lib/i18n";
import { t } from "@/lib/lang";
import { isAdmin, requireUser } from "@/lib/auth";
import { ABSENCE_LIMIT, RATING_LABEL, type RatingValue } from "@/lib/constants";
import { db } from "@/lib/db";
import { parseList } from "@/lib/json";
import { meetupPhase } from "@/lib/rules";
import { getAbsences, getFriendIds } from "@/lib/social";
import { formatDate } from "@/lib/time";

export default async function MePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser("/me");
  const tab =
    params.tab === "friends" || params.tab === "log" ? params.tab : "meetups";
  const TABS = [
    ["meetups", "我的局"],
    ["friends", "饭友"],
    ["log", "日志"],
  ] as const;
  const now = new Date();

  const meetups = await db.meetup.findMany({
    where: {
      cancelled: false,
      startsAt: { lt: now },
      members: { some: { userId: user.id, cancelledAt: null } },
    },
    include: {
      members: { where: { cancelledAt: null }, include: { user: true } },
    },
    orderBy: { startsAt: "desc" },
  });
  const ended = meetups.filter(
    (m) => meetupPhase(m, m.members.length, now) === "ENDED",
  );

  // 从首页挪过来：邀请我的局、我参加的局（首页只放广场）
  const include = {
    members: { where: { cancelledAt: null }, include: { user: true } },
  } as const;
  const [invited, mine, lang] = await Promise.all([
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
    db.meetup.findMany({
      where: {
        cancelled: false,
        members: { some: { userId: user.id, cancelledAt: null } },
        OR: [
          { startsAt: null },
          { startsAt: { gt: new Date(now.getTime() - 3 * 3600000) } },
        ],
      },
      include,
      orderBy: { startsAt: "asc" },
    }),
    getLang(),
  ]);
  const toItem = (m: (typeof mine)[number], badge?: string): ListItem => ({
    ...m,
    count: m.members.length,
    phase: meetupPhase(m, m.members.length, now),
    ages: [
      ...new Set(
        m.members
          .map((x) => x.user.ageRange)
          .filter((a): a is string => Boolean(a)),
      ),
    ],
    badge,
  });
  const [friendIds, absences, againRaters, myRatings] = await Promise.all([
    getFriendIds(user.id),
    getAbsences(user.id),
    db.rating.findMany({
      where: { rateeId: user.id, value: "AGAIN" },
      distinct: ["raterId"],
      select: { raterId: true },
    }),
    db.rating.findMany({
      where: { raterId: user.id, meetupId: { in: ended.map((m) => m.id) } },
    }),
  ]);
  const myChoice = new Map(
    myRatings.map((r) => [
      `${r.meetupId}:${r.rateeId}`,
      r.value as RatingValue,
    ]),
  );

  const stats = [
    ["吃过的饭局", ended.length],
    ["想再见你的人", againRaters.length],
    ["饭友", friendIds.length],
    ["缺席记录", absences.total],
  ] as const;

  return (
    <div>
      <Notice params={params} />
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={user.nickname ?? "?"} url={user.avatarUrl} size={64} />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{user.nickname ?? "还没填昵称"}</p>
          <p className="truncate text-sm text-muted">
            {user.bio ?? user.email}
          </p>
          <p className="text-xs text-muted">
            {parseList(user.tags).join(" · ")}
          </p>
        </div>
        <Link href="/profile?next=/me" className="btn-ghost shrink-0">
          编辑资料
        </Link>
      </div>

      {/* F10 自己的 rating：只显示汇总，不显示谁选了什么 */}
      <div className="mb-6 grid grid-cols-4 gap-2">
        {stats.map(([label, value]) => (
          <div key={label} className="card px-2 py-3 text-center">
            <p
              className={`h-display text-2xl font-bold ${label === "缺席记录" && value > 0 ? "text-red-700" : ""}`}
            >
              {value}
            </p>
            <p className="text-[11px] text-muted">{label}</p>
          </div>
        ))}
      </div>
      <p className="-mt-4 mb-6 text-xs text-muted">
        只显示汇总数字，不会告诉你具体是谁选了什么。
      </p>

      {/* 分页：我的局 / 饭友 / 日志 */}
      <nav className="mb-6 flex gap-2" aria-label="我的">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={key === "meetups" ? "/me" : `/me?tab=${key}`}
            aria-current={tab === key ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-[15px] ${tab === key ? "bg-sesame font-bold text-ink" : "text-muted hover:text-ink"}`}
          >
            {label}
            {key === "friends" && friendIds.length > 0 && (
              <span className="ml-1 text-xs text-muted">
                {friendIds.length}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {tab === "friends" && <FriendsPanel user={user} />}

      {tab === "meetups" && (
        <div id="activity" className="scroll-mt-24">
          {invited.length > 0 && (
            <Section title="邀请你的局">
              <div className="space-y-3">
                {invited.map((m) => (
                  <MeetupListItem key={m.id} m={toItem(m, "邀请")} />
                ))}
              </div>
            </Section>
          )}
          <Section title="我参加的局">
            {mine.length ? (
              <div className="space-y-3">
                {mine.map((m) => (
                  <MeetupListItem
                    key={m.id}
                    m={toItem(m, m.hostId === user.id ? "我发起" : undefined)}
                  />
                ))}
              </div>
            ) : (
              <Empty>
                还没有参加的局。去
                <Link href="/meetups" className="text-chili underline">
                  首页
                </Link>
                看看，或者
                <Link href="/meetups/new" className="text-chili underline">
                  发起一个
                </Link>
                。
              </Empty>
            )}
          </Section>
        </div>
      )}

      {tab === "log" && (
        <>
          {/* F11 饭局日志 */}
          <Section title="饭局日志">
            {ended.length ? (
              <ol className="relative space-y-3 border-l-2 border-line pl-4">
                {ended.map((m) => (
                  <li key={m.id} className="relative">
                    <span className="absolute -left-[23px] top-4 size-3 rounded-full bg-chili" />
                    <Link href={`/meetups/${m.id}`} className="card block">
                      <p className="text-xs text-muted">
                        {formatDate(m.startsAt!)} · {m.area}
                      </p>
                      <p className="font-semibold">
                        {m.restaurant}
                        {m.cuisine ? ` · ${m.cuisine}` : ""}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.members
                          .filter((x) => x.userId !== user.id)
                          .map((x) => {
                            const c = myChoice.get(`${m.id}:${x.userId}`);
                            return (
                              <span
                                key={x.id}
                                className={`chip ${c === "AGAIN" ? "bg-emerald-100 text-emerald-900" : ""}`}
                              >
                                {x.user.nickname}
                                {c ? ` · ${RATING_LABEL[c]}` : " · 未选"}
                              </span>
                            );
                          })}
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <Empty>
                吃完第一顿饭，这里会自动记下日期、餐厅和同桌的人。只有你自己看得到。
              </Empty>
            )}
          </Section>

          {/* F9 缺席记录与申诉 */}
          <Section title="缺席记录">
            {absences.total === 0 ? (
              <p className="text-sm text-muted">没有缺席记录，继续保持。</p>
            ) : (
              <div className="space-y-2">
                {absences.total >= ABSENCE_LIMIT && (
                  <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
                    缺席 {absences.total}{" "}
                    次，暂时不能报名陌生人饭局和系统凑局；饭友邀请不受影响。
                  </p>
                )}
                {absences.noShows.map((a) => (
                  <div key={a.reportIds[0]} className="card text-sm">
                    <p>
                      {a.meetup?.startsAt ? formatDate(a.meetup.startsAt) : ""}{" "}
                      {a.meetup?.restaurant}：{a.count} 位同桌举报你没到
                    </p>
                    {a.appealed ? (
                      <p className="mt-1 text-xs text-muted">
                        已申诉，等待人工审核
                      </p>
                    ) : (
                      <form action={appealAbsence} className="mt-2 flex gap-2">
                        {a.reportIds.map((id) => (
                          <input
                            key={id}
                            type="hidden"
                            name="reportId"
                            value={id}
                          />
                        ))}
                        <input
                          name="note"
                          placeholder="说明情况，例如我其实到了"
                          className="field text-xs"
                        />
                        <button className="btn-ghost shrink-0 text-xs">
                          申诉
                        </button>
                      </form>
                    )}
                  </div>
                ))}
                {absences.lateCancels.map((a) => (
                  <div key={a.meetup.id} className="card text-sm">
                    {formatDate(a.cancelledAt)} 在开饭前 24 小时内退出了「
                    {a.meetup.title}」
                  </div>
                ))}
              </div>
            )}
          </Section>
        </>
      )}

      {isAdmin(user) && (
        <Link href="/admin" className="btn-ghost mt-8 w-full">
          管理后台
        </Link>
      )}
      <div className="mt-8 flex items-center justify-between lg:hidden">
        <span className="text-sm text-muted">{t(lang).language}</span>
        <Suspense>
          <LangSwitch lang={lang} label={t(lang).language} />
        </Suspense>
      </div>
      <form action={logout} className="mt-10 text-center">
        <button className="btn-link">退出登录</button>
      </form>
    </div>
  );
}
