import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import {
  cancelMeetup,
  confirmAttendance,
  joinMeetup,
  leaveMeetup,
  pickTime,
  postMessage,
  submitRatings,
  vote,
} from "@/app/actions";
import { CopyLink } from "@/components/CopyLink";
import { MemberCard, type CardMember } from "@/components/MemberCard";
import { SubmitButton } from "@/components/SubmitButton";
import { Avatar, budgetText, Notice, Section } from "@/components/ui";
import { appUrl, getCurrentUser } from "@/lib/auth";
import { FREE_CANCEL_HOURS, RATING_LABEL, type RatingValue } from "@/lib/constants";
import { db } from "@/lib/db";
import { parseList } from "@/lib/json";
import { active, canSee, canSeeCards, loadMeetup, membershipOf, phaseOf } from "@/lib/meetups";
import { isProfileComplete } from "@/lib/profile";
import { commonGround, hasStarted, PHASE_LABEL } from "@/lib/rules";
import { formatTime } from "@/lib/time";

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
  const [m, user] = await Promise.all([loadMeetup(id), getCurrentUser()]);
  if (!m || !canSee(m, user?.id ?? null, token)) notFound();

  const now = new Date();
  const phase = phaseOf(m, now);
  const members = active(m.members);
  const me = membershipOf(m, user?.id);
  const isHost = user?.id === m.hostId;
  const showCards = canSeeCards(m, user?.id ?? null, now);
  const inviteUrl = `${appUrl()}/i/${m.inviteToken}`;
  const withinFreeCancel = m.startsAt ? m.startsAt.getTime() - now.getTime() > FREE_CANCEL_HOURS * 3600000 : true;

  // 匿名摘要：成局前只显示人数、年龄段、口味
  const ages = [...new Set(members.map((x) => x.user.ageRange).filter(Boolean))];
  const tasteCount = new Map<string, number>();
  for (const x of members) for (const c of parseList(x.user.cuisines)) tasteCount.set(c, (tasteCount.get(c) ?? 0) + 1);
  const tastes = [...tasteCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c]) => c);

  const myProfile = user && { tags: parseList(user.tags), cuisines: parseList(user.cuisines), school: user.school, major: user.major };
  const cards: CardMember[] = showCards
    ? members.map((x) => {
        const theirs = { tags: parseList(x.user.tags), cuisines: parseList(x.user.cuisines), school: x.user.school, major: x.user.major };
        return {
          id: x.userId,
          nickname: x.user.nickname ?? "饭友",
          avatarUrl: x.user.avatarUrl,
          ageRange: x.user.ageRange,
          bio: x.user.bio,
          tags: theirs.tags,
          school: x.user.school,
          major: x.user.major,
          common: myProfile ? commonGround(myProfile, theirs) : [],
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

  const canJoin = !me && ["PLANNING", "OPEN", "FORMED"].includes(phase) && members.length < m.maxSize;
  const loginNext = `/login?next=${encodeURIComponent(`/meetups/${id}${token ? `?t=${token}` : ""}`)}`;

  return (
    <div>
      <Notice params={sp} />

      <div className="card mb-5">
        <div className="mb-2 flex flex-wrap gap-1.5">
          <span className="chip bg-ink text-white">{PHASE_LABEL[phase]}</span>
          {m.mode === "SYSTEM" && <span className="chip">系统凑局</span>}
          {m.theme && <span className="chip">#{m.theme}</span>}
          {m.cuisine && <span className="chip">{m.cuisine}</span>}
          {!m.isPublic && <span className="chip">熟人局</span>}
        </div>
        <h1 className="h-display text-2xl font-bold">{m.title}</h1>
        <dl className="mt-3 grid grid-cols-[4.5rem_1fr] gap-y-1.5 text-sm">
          <dt className="text-muted">时间</dt>
          <dd className="font-semibold">{formatTime(m.startsAt)}{!m.startsAt && "（投票中）"}</dd>
          <dt className="text-muted">餐厅</dt>
          <dd>{m.restaurant}</dd>
          <dt className="text-muted">地址</dt>
          <dd>
            <a className="underline underline-offset-4" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${m.restaurant} ${m.address}`)}`}>
              {m.address}
            </a>{" "}
            · {m.area}
          </dd>
          <dt className="text-muted">预算</dt>
          <dd>{budgetText(m.budgetMin, m.budgetMax)} · 默认 AA</dd>
          <dt className="text-muted">人数</dt>
          <dd>
            {members.length} / {m.maxSize} 人 {members.length < m.minSize ? `· 还差 ${m.minSize - members.length} 人成局` : "· 已够人数"}
          </dd>
        </dl>
        {m.note && <p className="mt-3 rounded-xl bg-sesame px-3 py-2 text-sm">{m.note}</p>}
      </div>

      {/* 主要操作 */}
      <div className="mb-6 space-y-3">
        {!user && canJoin && (
          <Link href={loginNext} className="btn w-full py-3">登录后报名</Link>
        )}
        {user && canJoin && (
          <form action={joinMeetup.bind(null, id, token)}>
            <SubmitButton className="btn w-full py-3">{isProfileComplete(user) ? "报名这个饭局" : "填完资料后报名"}</SubmitButton>
          </form>
        )}
        {me && phase === "FORMED" && !me.confirmedAt && (
          <div className="card border-chili/40 bg-orange-50">
            <p className="font-semibold">已经凑够人了！确认出席后就能看到同桌的人。</p>
            <p className="mb-3 text-sm text-muted">确认后请准时到。开饭前 {FREE_CANCEL_HOURS} 小时内取消或缺席，会记一次缺席。</p>
            <form action={confirmAttendance.bind(null, id)}>
              <SubmitButton className="btn w-full">确认出席</SubmitButton>
            </form>
          </div>
        )}
        {me && (phase === "OPEN" || phase === "PLANNING") && (
          <p className="rounded-xl bg-sesame px-4 py-3 text-sm">你已报名。凑够 {m.minSize} 人、时间定下来后会成局，到时确认出席就能看到同桌的人。</p>
        )}
        {me && !hasStarted(m.startsAt) && !(isHost && m.mode === "USER") && ["PLANNING", "OPEN", "FORMED"].includes(phase) && (
          <form action={leaveMeetup.bind(null, id)}>
            <button className="btn-link w-full text-center">
              退出饭局{phase === "FORMED" && !withinFreeCancel ? `（离开饭不到 ${FREE_CANCEL_HOURS} 小时，会记一次缺席）` : ""}
            </button>
          </form>
        )}
      </div>

      {/* 投票选时间 */}
      {m.pollOptions.length > 0 && (
        <Section title={m.startsAt ? "时间投票（已定）" : "投票选时间"}>
          <div id="poll" className="card overflow-x-auto">
            <form action={vote.bind(null, id)}>
              <input type="hidden" name="t" value={token ?? ""} />
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="pb-2 font-normal">候选时间</th>
                    <th className="pb-2 font-normal">可以</th>
                    {[...voters.values()].length > 0 && <th className="pb-2 font-normal">谁可以</th>}
                    {!m.startsAt && <th className="pb-2 font-normal">我</th>}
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
                        <td className="py-2 pr-2 font-semibold whitespace-nowrap">{formatTime(o.startsAt)}{chosen && " ✓"}</td>
                        <td className="py-2 pr-2">
                          <span className="font-bold text-jade">{yes.length}</span>
                          {maybe.length > 0 && <span className="text-muted"> +{maybe.length}?</span>}
                        </td>
                        {voters.size > 0 && (
                          <td className="py-2 pr-2 text-xs text-muted">
                            {yes.map((v) => v.name).join("、")}
                            {maybe.length > 0 && <span>{yes.length ? "；" : ""}也许：{maybe.map((v) => v.name).join("、")}</span>}
                          </td>
                        )}
                        {!m.startsAt && (
                          <td className="py-2 pr-2">
                            <select name={`o_${o.id}`} defaultValue={myVotes.get(o.id) ?? "NO"} className="rounded-lg border border-line bg-white px-2 py-1 text-xs">
                              <option value="YES">可以</option>
                              <option value="MAYBE">也许</option>
                              <option value="NO">不行</option>
                            </select>
                          </td>
                        )}
                        {isHost && !m.startsAt && (
                          <td className="py-2">
                            <button formAction={pickTime.bind(null, id, o.id)} className="btn-ghost px-3 py-1 text-xs">定这个</button>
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
                    <input name="name" required maxLength={20} defaultValue={voterKey ? voters.get(voterKey) : ""} placeholder="你的名字（不用注册）" className="field" />
                  )}
                  <SubmitButton className="btn shrink-0">{myVotes.size ? "更新投票" : "提交投票"}</SubmitButton>
                </div>
              )}
            </form>
          </div>
        </Section>
      )}

      {/* 邀请链接 */}
      {(me || isHost) && ["PLANNING", "OPEN", "FORMED"].includes(phase) && (
        <Section title="邀请朋友">
          <CopyLink url={inviteUrl} />
          <p className="mt-1.5 text-xs text-muted">发到微信群或私聊。收到链接的人不用注册就能投票选时间，想报名再登录。</p>
        </Section>
      )}

      {/* 成员 */}
      <Section title={showCards ? "同桌的人" : "已报名"}>
        {showCards ? (
          <div className="grid gap-3">
            {cards.map((c) => (
              <MemberCard key={c.id} m={c} meetupId={id} isMe={c.id === user?.id} canReportNoShow={hasStarted(m.startsAt)} />
            ))}
          </div>
        ) : (
          <div className="card">
            <div className="flex -space-x-2">
              {members.map((x, i) => (
                <span key={x.id} className="grid size-10 place-items-center rounded-full border-2 border-paper bg-sesame text-sm text-muted">
                  {i + 1}
                </span>
              ))}
              {Array.from({ length: m.maxSize - members.length }).map((_, i) => (
                <span key={`e${i}`} className="grid size-10 place-items-center rounded-full border-2 border-dashed border-line bg-paper text-xs text-muted">空</span>
              ))}
            </div>
            <p className="mt-3 text-sm">
              {members.length} 人报名{ages.length > 0 && <> · 年龄段 {ages.join("、")}</>}
              {tastes.length > 0 && <> · 大家爱吃 {tastes.join("、")}</>}
            </p>
            <p className="mt-1 text-xs text-muted">为了保护隐私，成局并确认出席后才显示成员卡片。</p>
          </div>
        )}
      </Section>

      {/* 饭后选择 */}
      {phase === "ENDED" && me && (
        <Section title="下次还想见到谁？">
          <form action={submitRatings.bind(null, id)} className="card space-y-4">
            <p className="text-sm text-muted">只有你自己知道你选了什么。双方都选“想再见”才会互相出现在饭友列表；选“不想再见”以后不会再同桌。</p>
            {cards.filter((c) => c.id !== user?.id).map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-3">
                <Avatar name={c.nickname} url={c.avatarUrl} size={36} />
                <span className="min-w-20 flex-1 font-semibold">{c.nickname}</span>
                <div className="flex gap-1">
                  {(Object.keys(RATING_LABEL) as RatingValue[]).map((v) => (
                    <label key={v} className="cursor-pointer">
                      <input type="radio" name={`r_${c.id}`} value={v} defaultChecked={(ratingOf.get(c.id) ?? "NEUTRAL") === v} className="peer sr-only" />
                      <span className={`chip px-3 py-1.5 text-sm ${v === "AGAIN" ? "peer-checked:bg-jade" : v === "NEVER" ? "peer-checked:bg-red-700" : "peer-checked:bg-ink"} peer-checked:text-white`}>
                        {RATING_LABEL[v]}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <SubmitButton className="btn w-full">{myRatings.length ? "更新选择" : "提交"}</SubmitButton>
          </form>
        </Section>
      )}

      {/* 饭前留言板 */}
      {showCards && (
        <Section title="饭前留言板">
          <div id="board" className="card space-y-3">
            <p className="text-xs text-muted">只用来说“我迟到 10 分钟”“我们在靠窗那桌”。饭局结束后关闭，想继续聊就现场加微信。</p>
            {messages.map((msg) => (
              <div key={msg.id} className="flex gap-2 text-sm">
                <Avatar name={msg.user.nickname ?? "?"} url={msg.user.avatarUrl} size={28} />
                <p>
                  <span className="font-semibold">{msg.user.nickname}</span>
                  <span className="ml-2 text-xs text-muted">{formatTime(msg.createdAt)}</span>
                  <br />
                  {msg.body}
                </p>
              </div>
            ))}
            {phase === "FORMED" ? (
              <form action={postMessage.bind(null, id)} className="flex gap-2">
                <input name="body" required maxLength={200} placeholder="我大概 7:10 到" className="field" />
                <SubmitButton className="btn shrink-0">发送</SubmitButton>
              </form>
            ) : (
              <p className="text-xs text-muted">留言板已关闭。</p>
            )}
          </div>
        </Section>
      )}

      {phase === "ENDED" && me && (
        <Link href={`/meetups/new?again=${id}`} className="btn-ghost w-full">和这桌人再约一次</Link>
      )}

      {isHost && ["PLANNING", "OPEN", "FORMED"].includes(phase) && (
        <form action={cancelMeetup.bind(null, id)} className="mt-8 text-center">
          <button className="btn-link text-red-700">取消这个饭局</button>
        </form>
      )}
    </div>
  );
}
