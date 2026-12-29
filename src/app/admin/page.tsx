import Link from "next/link";
import { addRestaurant, resolveReport, toggleRestaurant } from "./actions";
import { FeedbackList } from "@/components/FeedbackList";
import { SubmitButton } from "@/components/SubmitButton";
import { Empty, Notice, Section } from "@/components/ui";
import { PilotPanel } from "@/components/PilotPanel";
import { isAdmin, requireAdmin } from "@/lib/auth";
import { AREAS, CUISINES } from "@/lib/constants";
import { db } from "@/lib/db";
import { cohorts, funnel, SMALL_SAMPLE } from "@/lib/funnel";
import { parseList } from "@/lib/json";
import { computeMetrics } from "@/lib/metrics";
import { pilot } from "@/lib/pilot";
import { SCENES, sceneOf } from "@/lib/templates";
import { formatDate, formatTime } from "@/lib/time";

const KIND = { NO_SHOW: "缺席", ABUSE: "骚扰 / 不当行为" } as Record<string, string>;
const STATUS = { OPEN: "待处理", APPEALED: "已申诉", UPHELD: "成立", DISMISSED: "已撤销" } as Record<string, string>;

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  await requireAdmin();
  const [users, profiled, meetups, ratings, noShows, reports, restaurants, wrote] = await Promise.all([
    db.user.findMany({ select: { id: true, createdAt: true, email: true } }),
    // 和 isProfileComplete 同一口径；照片很大，只在数据库里判断，不取出来
    db.user.findMany({ where: { nickname: { notIn: [""] }, bio: { notIn: [""] }, ageRange: { not: null }, avatarUrl: { startsWith: "data:image/" } }, select: { id: true, tags: true } }),
    db.meetup.findMany({ select: { id: true, hostId: true, mode: true, isPublic: true, templateKey: true, createdAt: true, flexSlots: true, startsAt: true, departedAt: true, cancelled: true, minSize: true, members: { select: { userId: true, via: true, slots: true, joinedAt: true, cancelledAt: true, removedAt: true } } } }),
    db.rating.findMany({ select: { meetupId: true, raterId: true, rateeId: true, value: true, createdAt: true } }),
    db.report.findMany({ where: { kind: "NO_SHOW", status: { not: "DISMISSED" }, meetupId: { not: null } }, select: { meetupId: true, reportedId: true } }),
    db.report.findMany({
      where: { status: { in: ["OPEN", "APPEALED"] } },
      include: { reporter: true, reported: true, meetup: true },
      orderBy: [{ status: "desc" }, { createdAt: "asc" }],
    }),
    db.restaurant.findMany({ orderBy: [{ active: "desc" }, { area: "asc" }] }),
    // 收获只有本人能看：这里只查谁写过，不取内容
    db.meetupMember.findMany({ where: { takeaway: { not: null } }, select: { meetupId: true, userId: true } }),
  ]);
  const m = computeMetrics(meetups, ratings, noShows.map((r) => ({ meetupId: r.meetupId!, reportedId: r.reportedId })));
  const profileDone = new Set(profiled.filter((u) => parseList(u.tags).length >= 3).map((u) => u.id));
  const people = users.map((u) => ({ ...u, profileDone: profileDone.has(u.id) }));
  const absences = noShows.map((r) => ({ meetupId: r.meetupId!, reportedId: r.reportedId }));
  const steps = funnel(people, meetups, ratings, absences);
  const weeks = cohorts(people, meetups, absences).slice(0, 8);
  const scene = params.scene && params.scene in SCENES ? params.scene : null;
  const inScene = new Set(meetups.filter((x) => sceneOf(x.templateKey) === scene).map((x) => x.id));
  const trial = pilot({
    meetups,
    inScope: scene ? (id) => inScene.has(id) : undefined,
    ratings,
    noShows: absences,
    wrote,
    staff: new Set(users.filter(isAdmin).map((u) => u.id)),
  });
  const show = (v: number | null) => (v == null ? "—" : `${v}%`);
  const tiles: [string, string, string][] = [
    ["本周互相想再见", String(m.mutualThisWeek), `累计 ${m.mutualTotal} 对（北极星）`],
    ["成局率", show(m.formRate), `${m.formedCount} / ${m.pastCount} 个到点的饭局`],
    ["没被报缺席", show(m.attendanceRate), "没人举报就算到了，比真实到场高"],
    ["饭后选择完成率", show(m.ratingRate), "已结束饭局的成员"],
    ["30 天复约率", show(m.repeat30Rate), `${m.repeatEligible} 人可计算`],
    ["用户", String(users.length), `${profileDone.size} 人填完资料`],
  ];

  return (
    <div>
      <h1 className="h-display mb-4 text-3xl font-bold">管理后台</h1>
      <Notice params={params} />

      <PilotPanel data={trial} scene={scene} />

      <Section title="核心指标">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {tiles.map(([label, value, sub]) => (
            <div key={label} className="card">
              <p className="text-xs text-muted">{label}</p>
              <p className="h-display text-2xl font-bold">{value}</p>
              <p className="text-[11px] text-muted">{sub}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="新用户走到哪一步">
        <div className="card space-y-2">
          {steps.map((s) => (
            <div key={s.key} className="text-sm">
              <div className="flex justify-between gap-3">
                <span>{s.label}</span>
                <span><b>{s.count}</b> 人{s.fromPrev != null && <span className="text-muted"> · 上一步的 {s.fromPrev}%</span>}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-sesame"><div className="h-2 rounded-full bg-chili" style={{ width: `${users.length ? (s.count / users.length) * 100 : 0}%` }} /></div>
            </div>
          ))}
          {users.length < SMALL_SAMPLE && <p className="text-xs text-muted">不到 {SMALL_SAMPLE} 人，比例只作参考，先看人数。</p>}
        </div>
      </Section>

      <Section title="按注册周看留存">
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted"><tr><th className="py-1 pr-3">注册周</th><th className="pr-3">人数</th><th className="pr-3">7 天内加入</th><th className="pr-3">30 天内吃过</th><th>再吃一次</th></tr></thead>
            <tbody>
              {weeks.map((c) => (
                <tr key={c.week}><td className="whitespace-nowrap py-1 pr-3">{c.week.slice(5)}</td><td className="pr-3">{c.size}</td><td className="pr-3">{show(c.joined7)}</td><td className="pr-3">{show(c.ate30)}</td><td>{show(c.again30)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted">“—”表示还没过完观察期。“再吃一次”是第一次饭局后 30 天内。</p>
        </div>
      </Section>

      <Section title={`举报与申诉（${reports.length}）`}>
        <div id="reports" className="space-y-2">
          {reports.length === 0 && <Empty>没有待处理的举报。</Empty>}
          {reports.map((r) => (
            <div key={r.id} className="card text-sm">
              <div className="mb-1 flex flex-wrap gap-1.5">
                <span className="chip">{KIND[r.kind] ?? r.kind}</span>
                <span className={`chip ${r.status === "APPEALED" ? "bg-amber-500 text-white" : ""}`}>{STATUS[r.status]}</span>
                <span className="text-xs text-muted">{formatDate(r.createdAt)}</span>
              </div>
              <p>
                <b>{r.reporter.nickname ?? r.reporter.email}</b> 举报 <b>{r.reported.nickname ?? r.reported.email}</b>（{r.reported.email}）
              </p>
              {r.meetup && (
                <p className="text-xs text-muted">
                  饭局：<Link className="underline" href={`/meetups/${r.meetup.id}`}>{r.meetup.title}</Link> · {formatTime(r.meetup.startsAt)}
                </p>
              )}
              {r.note && <p className="mt-1 rounded-lg bg-sesame px-2 py-1 text-xs">{r.status === "APPEALED" ? "申诉说明：" : "说明："}{r.note}</p>}
              <div className="mt-2 flex gap-2">
                <form action={resolveReport.bind(null, r.id, "UPHELD")}><button className="btn-ghost text-xs">举报成立</button></form>
                <form action={resolveReport.bind(null, r.id, "DISMISSED")}><button className="btn-ghost text-xs">撤销（不计缺席）</button></form>
              </div>
            </div>
          ))}
          <p className="text-xs text-muted">骚扰类举报成立后，请人工决定是否删除账号；目前系统只自动拉黑双方。</p>
        </div>
      </Section>

      <FeedbackList />

      <Section title="系统凑局用的餐厅">
        <div id="restaurants" className="space-y-2">
          {restaurants.map((r) => (
            <div key={r.id} className={`card flex items-center justify-between gap-3 text-sm ${r.active ? "" : "opacity-50"}`}>
              <div>
                <p className="font-semibold">{r.name} · {r.cuisine}</p>
                <p className="text-xs text-muted">{r.address} · {r.area} · 人均 ${r.budgetMin}–{r.budgetMax}</p>
              </div>
              <form action={toggleRestaurant.bind(null, r.id)}>
                <button className="btn-ghost text-xs">{r.active ? "停用" : "启用"}</button>
              </form>
            </div>
          ))}
          <form action={addRestaurant} className="card grid gap-2 sm:grid-cols-2">
            <input name="name" required placeholder="餐厅名" className="field" />
            <input name="address" required placeholder="地址" className="field" />
            <select name="area" required defaultValue="" className="field">
              <option value="" disabled>区域</option>
              {AREAS.map((a) => <option key={a}>{a}</option>)}
            </select>
            <select name="cuisine" required defaultValue="" className="field">
              <option value="" disabled>菜系</option>
              {CUISINES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input name="budgetMin" type="number" min={0} required placeholder="人均最低 $" className="field" />
            <input name="budgetMax" type="number" min={0} required placeholder="人均最高 $" className="field" />
            <SubmitButton className="btn sm:col-span-2">添加餐厅</SubmitButton>
          </form>
        </div>
      </Section>
    </div>
  );
}
