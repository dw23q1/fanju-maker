import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import {
  cancelMeetup,
  departFlex,
  departMeetup,
  flexToPoll,
  joinMeetup,
  leaveMeetup,
  removeMember,
  pickTime,
  postMessage,
  submitRatings,
  vote,
} from "@/app/actions";
import { CopyLink } from "@/components/CopyLink";
import { DemoDetail } from "@/components/DemoDetail";
import { MemberCard, type CardMember } from "@/components/MemberCard";
import { DayCircles } from "@/components/DayCircles";
import { DepartPicker } from "@/components/DepartPicker";
import { SubmitButton } from "@/components/SubmitButton";
import { Avatar, budgetText, Notice, Section } from "@/components/ui";
import { appUrl, getCurrentUser } from "@/lib/auth";
import { AUTO_DEPART_HOURS, categoryOf, MIN_TO_DEPART, RATING_LABEL, RATING_LABEL_EN, type RatingValue } from "@/lib/constants";
import { Icon } from "@/components/Icon";
import { db } from "@/lib/db";
import { parseList } from "@/lib/json";
import { active, canSee, canSeeCards, hasRoom, loadMeetup, membershipOf, phaseOf } from "@/lib/meetups";
import { isProfileComplete } from "@/lib/profile";
import { commonGround, hasStarted, phaseLabel } from "@/lib/rules";
import { DETAIL } from "@/lib/detailText";
import { getLang } from "@/lib/i18n";
import { postLang } from "@/lib/lang";
import { BRAND, shareWhen, shareWhere } from "@/lib/share";
import { BAND_TIMES, bandsOf, dayCounts, daysOf, nextDates, parseSlots, slotOf, slotSummary, suggestTimes } from "@/lib/slots";
import { formatCardTime } from "@/lib/time";

/** 分享到群里时显示这个局的标题、时间和地点。仅受邀可见的局，链接里没带邀请码就只显示网站名。 */
export async function generateMetadata({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }): Promise<Metadata> {
  const [{ id }, { t: token }] = await Promise.all([params, searchParams]);
  const m = await db.meetup.findUnique({ where: { id }, select: { title: true, note: true, isOnline: true, restaurant: true, startsAt: true, flexSlots: true, isPublic: true, inviteToken: true, cancelled: true } });
  if (!m || (!m.isPublic && token !== m.inviteToken)) return {};
  // 群里的人不一定和发链接的人用同一种界面语言，所以按帖子本身的语言写
  const lang = postLang(m);
  const title = `${m.title} · ${BRAND[lang].name}`;
  const description = m.cancelled ? (lang === "en" ? "This plan was cancelled." : "这个局已取消。") : `${shareWhen(m, lang)}, ${shareWhere(m, lang)}`.replace(", ", lang === "en" ? ", " : "，");
  const image = `/api/og?id=${id}${m.isPublic ? "" : `&t=${token}`}&v=${m.startsAt?.getTime() ?? 0}`;
  return {
    title,
    description,
    openGraph: { title, description, siteName: BRAND[lang].name, type: "website", images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
    ...(m.isPublic ? {} : { robots: { index: false } }),
  };
}

export default async function MeetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const token = sp.t ?? null;
  if (id.startsWith("demo-")) return <DemoDetail id={id} lang={await getLang()} />;
  const [m, user, lang] = await Promise.all([loadMeetup(id), getCurrentUser(), getLang()]);
  const T = DETAIL[lang];
  if (!m || !canSee(m, user?.id ?? null, token)) notFound();

  const now = new Date();
  const phase = phaseOf(m, now);
  const members = active(m.members);
  const me = membershipOf(m, user?.id);
  const isHost = user?.id === m.hostId;
  const showCards = canSeeCards(m, user?.id ?? null, now);
  const inviteUrl = `${appUrl()}/i/${m.inviteToken}`;

  // 成局前只显示头像、昵称和年龄段
  const ages = [...new Set(members.map((x) => x.user.ageRange).filter(Boolean))];

  const myProfile = user && { tags: parseList(user.tags), cuisines: parseList(user.cuisines), school: user.school, major: user.major };
  // 已注销的人没有资料可看，也不用再选想不想再见
  const cards: CardMember[] = showCards
    ? members.filter((x) => !x.user.deletedAt).map((x) => {
        const theirs = { tags: parseList(x.user.tags), cuisines: parseList(x.user.cuisines), school: x.user.school, major: x.user.major };
        return {
          id: x.userId,
          nickname: x.user.nickname ?? T.friend,
          avatarUrl: x.user.avatarUrl,
          ageRange: x.user.ageRange,
          bio: x.user.bio,
          tags: theirs.tags,
          school: x.user.school,
          major: x.user.major,
          common: myProfile ? commonGround(myProfile, theirs, lang) : [],
          confirmed: Boolean(x.confirmedAt),
          isHost: x.userId === m.hostId && m.mode === "USER",
        };
      })
    : [];

  const [messages, myRatings] = await Promise.all([
    showCards ? db.meetupMessage.findMany({ where: { meetupId: id }, include: { user: true }, orderBy: { createdAt: "asc" } }) : [],
    phase === "ENDED" && user ? db.rating.findMany({ where: { meetupId: id, raterId: user.id } }) : [],
  ]);
  const ratingOf = new Map(myRatings.map((r) => [r.rateeId, r.value]));

  // 投票
  const voterKey = user ? `u:${user.id}` : (await cookies()).get("fj_guest")?.value ? `g:${(await cookies()).get("fj_guest")!.value}` : null;
  const voters = new Map<string, string>();
  for (const o of m.pollOptions) for (const v of o.votes) voters.set(v.voterKey, v.name);
  const myVotes = new Map(m.pollOptions.flatMap((o) => o.votes.filter((v) => v.voterKey === voterKey).map((v) => [o.id, v.value])));

  const recruiting = phase === "PLANNING" || phase === "OPEN";
  // “人齐再定”：发起人给出每周方便的时段，加入的人在里面勾，发车时一起定具体时间
  const hostSlots = parseSlots(m.flexSlots);
  const isFlex = hostSlots.length > 0 && !m.startsAt;
  const flexDepart = isFlex && isHost && m.pollOptions.length === 0 && recruiting;
  const slotsOf = (x: (typeof members)[number]) => parseSlots(x.slots);
  const hostDays = daysOf(hostSlots);
  const dCounts = dayCounts(hostSlots, members.map(slotsOf));
  const departDates = Object.fromEntries(hostDays.map((d) => [d, nextDates(d, 2, now)]));
  const departMissing = Object.fromEntries(hostDays.map((d) => [d, members.filter((x) => !daysOf(slotsOf(x)).includes(d)).map((x) => x.user.nickname ?? "")]));
  const departTimes = bandsOf(hostSlots).flatMap((b) => BAND_TIMES[b]);
  const suggestions = flexDepart ? suggestTimes(hostSlots, members.map(slotsOf), now, 3) : [];
  const excused = Boolean(me && m.flexSlots && m.startsAt && !parseSlots(me.slots).includes(slotOf(m.startsAt)));
  const canJoin = !me && recruiting && hasRoom(m, members.length);
  const loginNext = `/login?next=${encodeURIComponent(`/meetups/${id}${token ? `?t=${token}` : ""}`)}`;

  const cat = categoryOf(m.category);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${m.restaurant} ${m.address}`)}`;
  // 访客看不到真人照片
  const face = (u: { nickname: string | null; avatarUrl: string | null }) => ({ name: u.nickname ?? "?", url: user ? u.avatarUrl : null });

  return (
    <div className="pt-1">
      <Notice params={sp} lang={lang} />
      {/* 电脑版左图右文（参考小红书笔记页），手机版上下排 */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-6">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex aspect-[4/3] w-full flex-col justify-between rounded-3xl p-6 sm:aspect-[4/5] sm:p-10 lg:aspect-auto lg:h-[min(calc(100dvh-140px),760px)]"
            style={{ background: m.coverAt ? `linear-gradient(180deg, rgba(0,0,0,.25) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0) 50%, rgba(0,0,0,.6) 100%), center / cover no-repeat url("/api/cover/${m.id}?v=${m.coverAt.getTime()}"), ${cat.tint}` : cat.tint }}
          >
            <div className={`flex items-center justify-between text-sm font-medium ${m.coverAt ? "text-white" : "text-[#3a3a3c]"}`}>
              <span>{cat[lang]}</span>
              {m.isOnline && <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-ink">{T.online}</span>}
            </div>
            <p className={`text-[28px] font-black leading-[1.12] tracking-tight sm:text-[52px] ${m.coverAt ? "text-white" : "text-ink"}`}>{m.title}</p>
          </div>
        </div>

        <div className="min-w-0 pb-24 lg:self-start lg:rounded-3xl lg:border lg:border-line lg:bg-paper lg:p-7">
          <div className="flex items-center gap-3">
            <Avatar name={face(m.host).name} url={face(m.host).url} size={40} />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold">{m.host.nickname}</p>
              <p className="truncate text-xs text-muted">{m.mode === "SYSTEM" ? T.systemMatch : T.host}{m.host.bio ? ` · ${m.host.bio}` : ""}</p>
            </div>
            <span className="ml-auto shrink-0 rounded-full bg-sesame px-3 py-1 text-xs font-bold">{isFlex && phase === "PLANNING" ? T.flexChip : phaseLabel(phase, lang)}</span>
          </div>

          <h1 className="mt-6 text-[26px] font-black leading-snug">{m.title}</h1>

          <ul className="mt-5 space-y-3.5 text-[15px]">
            <li className="flex gap-3">
              <Icon name="clock" size={20} className="mt-0.5 shrink-0 text-muted" />
              <span>{m.startsAt ? formatCardTime(m.startsAt, lang) : isFlex && m.pollOptions.length === 0 ? <>{slotSummary(hostSlots, lang)}<span className="block text-sm text-muted">{T.flexHint}</span></> : <>{T.pollPending}<a href="#poll" className="font-bold text-chili underline underline-offset-4">{T.goVote}</a></>}</span>
            </li>
            <li className="flex gap-3">
              <Icon name={m.isOnline ? "screen" : "pin"} size={20} className="mt-0.5 shrink-0 text-muted" />
              {m.isOnline ? (
                <span>{T.online} · {m.restaurant}</span>
              ) : (
                <span>
                  {m.restaurant}
                  <a href={mapUrl} target="_blank" rel="noreferrer" className="mt-0.5 block text-sm text-muted underline underline-offset-4">{m.address} · {m.area}</a>
                </span>
              )}
            </li>
            <li className="flex gap-3">
              <Icon name="users" size={20} className="mt-0.5 shrink-0 text-muted" />
              <span>
                {T.joined(members.length)}{m.maxSize ? T.maxSize(m.maxSize) : T.noLimit}
                {m.category === "FOOD" && <span className="block text-sm text-muted">{m.budgetMin || m.budgetMax ? `${budgetText(m.budgetMin, m.budgetMax, lang)} · ` : ""}{T.aa}</span>}
              </span>
            </li>
          </ul>

          {m.note && <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-[#3a3a3c]">{m.note}</p>}
          {(m.theme || (m.category === "FOOD" && m.cuisine) || !m.isPublic) && (
            <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-chili">
              {m.theme && <span>#{m.theme}</span>}
              {m.category === "FOOD" && m.cuisine && <span>#{m.cuisine}</span>}
              {!m.isPublic && <span className="text-muted">{T.inviteOnly}</span>}
            </p>
          )}

          {/* 谁会来：发车前只显示头像和昵称；发起人可以在发车前移出 */}
          {!showCards && (
            <section className="mt-8 border-t border-line pt-6">
              <h2 className="mb-4 text-[15px] font-bold">{T.whoComing}</h2>
              <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-5">
                {members.map((x) => (
                  <li key={x.id} className="relative flex flex-col items-center gap-1.5 text-center">
                    <Avatar name={face(x.user).name} url={face(x.user).url} size={48} />
                    <span className="w-full truncate text-xs text-[#3a3a3c]">{x.userId === m.hostId ? `${x.user.nickname}${T.hostTag}` : x.user.nickname}</span>
                    {isHost && recruiting && x.userId !== m.hostId && (
                      <form action={removeMember.bind(null, id, x.userId)} className="absolute -top-1 right-1">
                        <button aria-label={`${T.remove} ${x.user.nickname}`} title={T.remove} className="grid size-5 place-items-center rounded-full bg-ink/70 text-[11px] leading-none text-white hover:bg-ink">×</button>
                      </form>
                    )}
                  </li>
                ))}
                {m.maxSize != null &&
                  Array.from({ length: Math.max(0, Math.min(m.maxSize, 10) - members.length) }).map((_, i) => (
                    <li key={`e${i}`} className="flex flex-col items-center gap-1.5">
                      <span className="size-12 rounded-full border-2 border-dashed border-line" />
                      <span className="text-xs text-muted">{T.emptySeat}</span>
                    </li>
                  ))}
              </ul>
              {ages.length > 0 && <p className="mt-4 text-xs text-muted">{T.ages(ages.join(T.sep))}</p>}
            </section>
          )}

          {/* 主要操作：手机版固定在底部 */}
          <div
            className={
              user && canJoin && isFlex
                ? "mt-8" // 要勾时段，表单比较高，不固定在底部
                : "fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-10 border-t border-line bg-white/95 px-5 py-3 backdrop-blur lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0"
            }
          >
            {!user && canJoin && <Link href={loginNext} className="btn h-12 w-full text-base">{T.join}</Link>}
            {user && canJoin && isFlex && (
              <form action={joinMeetup.bind(null, id, token)} className="space-y-4 rounded-2xl border border-line p-5">
                <div>
                  <p className="text-[15px] font-bold">{T.pickSlots}</p>
                  <p className="mt-0.5 text-xs text-muted">{T.pickSlotsHint}</p>
                </div>
                <DayCircles lang={lang} enabledDays={hostDays} counts={dCounts} showBands={false} />
                <SubmitButton className="btn h-12 w-full text-base">{isProfileComplete(user) ? T.join : T.joinAfterProfile}</SubmitButton>
              </form>
            )}
            {user && canJoin && !isFlex && (
              <form action={joinMeetup.bind(null, id, token)}>
                <SubmitButton className="btn h-12 w-full text-base">{isProfileComplete(user) ? T.join : T.joinAfterProfile}</SubmitButton>
              </form>
            )}
            {isHost && phase === "OPEN" &&
              (members.length >= MIN_TO_DEPART ? (
                <form action={departMeetup.bind(null, id)}>
                  <SubmitButton className="btn h-12 w-full text-base">{T.depart}</SubmitButton>
                </form>
              ) : (
                <p className="flex h-12 items-center justify-center rounded-full bg-sesame text-[15px] text-muted">{T.waitJoin}</p>
              ))}
            {flexDepart &&
              (members.length >= MIN_TO_DEPART ? (
                <a href="#depart" className="btn h-12 w-full text-base lg:hidden">{T.departSetTime}</a>
              ) : (
                <p className="flex h-12 items-center justify-center rounded-full bg-sesame text-[15px] text-muted">{T.waitJoin}</p>
              ))}
            {isHost && phase === "PLANNING" && !flexDepart && <p className="flex h-12 items-center justify-center rounded-full bg-sesame text-[15px] text-muted">{T.setTimeFirst}</p>}
            {me && !isHost && recruiting && <p className="flex h-12 items-center justify-center rounded-full bg-sesame text-[15px] font-bold">{T.joinedWait}</p>}
            {me && phase === "FORMED" && <p className="flex h-12 items-center justify-center rounded-full bg-sesame text-[15px] font-bold">{T.departed}</p>}
            {!me && recruiting && !canJoin && <p className="flex h-12 items-center justify-center rounded-full bg-sesame text-[15px] text-muted">{T.full}</p>}
            {!me && !recruiting && <p className="flex h-12 items-center justify-center rounded-full bg-sesame text-[15px] text-muted">{phase === "FORMED" ? T.alreadyDeparted : phaseLabel(phase, lang)}</p>}
            {isHost && phase === "OPEN" && (
              <p className="mt-2 hidden text-xs leading-relaxed text-muted lg:block">{T.departHint(AUTO_DEPART_HOURS)}</p>
            )}
          </div>
          {me && !hasStarted(m.startsAt) && !(isHost && m.mode === "USER") && (recruiting || phase === "FORMED") && (
            <form action={leaveMeetup.bind(null, id)} className="mt-3 text-center">
              <button className="btn-link">{T.leave}{phase === "FORMED" ? (excused ? T.leaveExcused : T.leaveAbsent) : ""}</button>
            </form>
          )}

          {flexDepart && members.length >= MIN_TO_DEPART && (
            <section id="depart" className="mt-8 scroll-mt-24 rounded-2xl border border-line p-5">
              <h2 className="text-[15px] font-bold">{T.departTitle}</h2>
              <p className="mb-4 mt-0.5 text-sm text-muted">{T.departSub(members.length)}</p>
              <DepartPicker
                action={departFlex.bind(null, id)}
                lang={lang}
                hostDays={hostDays}
                counts={dCounts}
                total={members.length}
                dates={departDates}
                missing={departMissing}
                times={departTimes}
              />
              <form action={departFlex.bind(null, id)} className="mt-4">
                <label className="mb-1.5 block text-sm font-semibold" htmlFor="customStart">{T.orCustom}</label>
                <div className="flex gap-2">
                  <input id="customStart" name="startsAt" type="datetime-local" required className="field min-w-0" />
                  <SubmitButton className="btn-ghost shrink-0">{T.depart}</SubmitButton>
                </div>
              </form>
              <p className="mt-3 text-xs leading-relaxed text-muted">{T.departNote}</p>
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-semibold text-chili">{T.unsure}</summary>
                <form action={flexToPoll.bind(null, id)} className="mt-3 space-y-2">
                  {[0, 1, 2].map((i) => (
                    <input key={i} name="option" type="datetime-local" required={i < 2} defaultValue={suggestions[i]?.at} aria-label={T.option(i + 1)} className="field" />
                  ))}
                  <SubmitButton className="btn-ghost w-full">{T.startPoll}</SubmitButton>
                </form>
              </details>
            </section>
          )}

          <div className="mt-10 space-y-2">
            {/* 投票选时间 */}
            {m.pollOptions.length > 0 && (
              <Section title={m.startsAt ? T.pollDone : T.poll}>
                <div id="poll" className="card overflow-x-auto">
                  <form action={vote.bind(null, id)}>
                    <input type="hidden" name="t" value={token ?? ""} />
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-muted">
                          <th className="pb-2 font-normal">{T.colOption}</th>
                          <th className="pb-2 font-normal">{T.colYes}</th>
                          {[...voters.values()].length > 0 && <th className="pb-2 font-normal">{T.colWho}</th>}
                          {!m.startsAt && <th className="pb-2 font-normal">{T.colMe}</th>}
                          {isHost && !m.startsAt && <th />}
                        </tr>
                      </thead>
                      <tbody>
                        {m.pollOptions.map((o) => {
                          const yes = o.votes.filter((v) => v.value === "YES");
                          const maybe = o.votes.filter((v) => v.value === "MAYBE");
                          const chosen = m.startsAt?.getTime() === o.startsAt.getTime();
                          return (
                            <tr key={o.id} className={`border-t border-line ${chosen ? "bg-emerald-50" : ""}`}>
                              <td className="py-2 pr-2 font-semibold whitespace-nowrap">{formatCardTime(o.startsAt, lang)}{chosen && " ✓"}</td>
                              <td className="py-2 pr-2">
                                <span className="font-bold text-jade">{yes.length}</span>
                                {maybe.length > 0 && <span className="text-muted"> +{maybe.length}?</span>}
                              </td>
                              {voters.size > 0 && (
                                <td className="py-2 pr-2 text-xs text-muted">
                                  {yes.map((v) => v.name).join(T.sep)}
                                  {maybe.length > 0 && <span>{yes.length ? "; " : ""}{T.maybe}: {maybe.map((v) => v.name).join(T.sep)}</span>}
                                </td>
                              )}
                              {!m.startsAt && (
                                <td className="py-2 pr-2">
                                  <select name={`o_${o.id}`} defaultValue={myVotes.get(o.id) ?? "NO"} className="rounded-lg border border-line bg-white px-2 py-1 text-xs">
                                    <option value="YES">{T.colYes}</option>
                                    <option value="MAYBE">{T.maybe}</option>
                                    <option value="NO">{T.no}</option>
                                  </select>
                                </td>
                              )}
                              {isHost && !m.startsAt && (
                                <td className="py-2">
                                  <button formAction={pickTime.bind(null, id, o.id)} className="btn-ghost px-3 py-1 text-xs">{T.pick}</button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {!m.startsAt && (
                      <div className="mt-3 flex gap-2">
                        {!user && (
                          <input name="name" required maxLength={20} defaultValue={voterKey ? voters.get(voterKey) : ""} placeholder={T.yourName} className="field" />
                        )}
                        <SubmitButton className="btn shrink-0">{myVotes.size ? T.updateVote : T.submitVote}</SubmitButton>
                      </div>
                    )}
                  </form>
                </div>
              </Section>
            )}

            {/* 邀请链接 */}
            {(me || isHost) && recruiting && (
              <Section title={T.invite}>
                <CopyLink url={inviteUrl} label={lang === "en" ? "Copy invite link" : undefined} copied={lang === "en" ? "Copied" : undefined} />
                <p className="mt-1.5 text-xs text-muted">{T.inviteHint}</p>
              </Section>
            )}

            {/* 成局并确认出席后：完整资料卡 */}
            {showCards && (
              <Section title={T.together}>
                <div className="grid gap-3">
                  {cards.map((c) => (
                    <MemberCard key={c.id} lang={lang} m={c} meetupId={id} isMe={c.id === user?.id} canReportNoShow={hasStarted(m.startsAt)} />
                  ))}
                </div>
              </Section>
            )}

            {/* 饭后选择 */}
            {phase === "ENDED" && me && (
              <Section title={T.meetAgain}>
                <form action={submitRatings.bind(null, id)} className="card space-y-4">
                  <p className="text-sm text-muted">{T.meetAgainHint}</p>
                  {cards.filter((c) => c.id !== user?.id).map((c) => (
                    <div key={c.id} className="flex flex-wrap items-center gap-3">
                      <Avatar name={c.nickname} url={c.avatarUrl} size={36} />
                      <span className="min-w-20 flex-1 font-semibold">{c.nickname}</span>
                      <div className="flex gap-1">
                        {(Object.keys(RATING_LABEL) as RatingValue[]).map((v) => (
                          <label key={v} className="cursor-pointer">
                            <input type="radio" name={`r_${c.id}`} value={v} defaultChecked={(ratingOf.get(c.id) ?? "NEUTRAL") === v} className="peer sr-only" />
                            <span className={`chip px-3 py-1.5 text-sm ${v === "AGAIN" ? "peer-checked:bg-jade" : v === "NEVER" ? "peer-checked:bg-red-700" : "peer-checked:bg-ink"} peer-checked:text-white`}>
                              {(lang === "en" ? RATING_LABEL_EN : RATING_LABEL)[v]}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <SubmitButton className="btn w-full">{myRatings.length ? T.update : T.submit}</SubmitButton>
                </form>
              </Section>
            )}

            {/* 饭前留言板 */}
            {showCards && (
              <Section title={T.board}>
                <div id="board" className="card space-y-3">
                  <p className="text-xs text-muted">{T.boardHint}</p>
                  {messages.map((msg) => (
                    <div key={msg.id} className="flex gap-2 text-sm">
                      <Avatar name={msg.user.nickname ?? "?"} url={msg.user.avatarUrl} size={28} />
                      <p>
                        <span className="font-semibold">{msg.user.nickname}</span>
                        <span className="ml-2 text-xs text-muted">{formatCardTime(msg.createdAt, lang)}</span>
                        <br />
                        {msg.body}
                      </p>
                    </div>
                  ))}
                  {phase === "FORMED" ? (
                    <form action={postMessage.bind(null, id)} className="flex gap-2">
                      <input name="body" required maxLength={200} placeholder={T.boardPlaceholder} className="field" />
                      <SubmitButton className="btn shrink-0">{T.send}</SubmitButton>
                    </form>
                  ) : (
                    <p className="text-xs text-muted">{T.boardClosed}</p>
                  )}
                </div>
              </Section>
            )}

            {phase === "ENDED" && me && (
              <Link href={`/meetups/new?again=${id}`} className="btn-ghost w-full">{T.again}</Link>
            )}

            {isHost && (recruiting || phase === "FORMED") && (
              <form action={cancelMeetup.bind(null, id)} className="mt-8 text-center">
                <button className="btn-link text-red-700">{T.cancel}</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
