import Link from "next/link";
import { addRestaurant, resolveReport, toggleRestaurant } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Empty, Notice, Section } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { AREAS, CUISINES } from "@/lib/constants";
import { db } from "@/lib/db";
import { computeMetrics } from "@/lib/metrics";
import { formatDate, formatTime } from "@/lib/time";

const KIND = { NO_SHOW: "缺席", ABUSE: "骚扰 / 不当行为" } as Record<string, string>;
const STATUS = { OPEN: "待处理", APPEALED: "已申诉", UPHELD: "成立", DISMISSED: "已撤销" } as Record<string, string>;

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  await requireAdmin();
  const [userCount, profiled, meetups, ratings, noShows, reports, restaurants] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { nickname: { not: null }, bio: { not: null } } }),
    db.meetup.findMany({ select: { id: true, startsAt: true, cancelled: true, minSize: true, members: { select: { userId: true, cancelledAt: true } } } }),
    db.rating.findMany({ select: { meetupId: true, raterId: true, rateeId: true, value: true, createdAt: true } }),
    db.report.findMany({ where: { kind: "NO_SHOW", status: { not: "DISMISSED" }, meetupId: { not: null } }, select: { meetupId: true, reportedId: true } }),
    db.report.findMany({
      where: { status: { in: ["OPEN", "APPEALED"] } },
      include: { reporter: true, reported: true, meetup: true },
      orderBy: [{ status: "desc" }, { createdAt: "asc" }],
    }),
    db.restaurant.findMany({ orderBy: [{ active: "desc" }, { area: "asc" }] }),
  ]);
  const m = computeMetrics(meetups, ratings, noShows.map((r) => ({ meetupId: r.meetupId!, reportedId: r.reportedId })));
  const show = (v: number | null) => (v == null ? "—" : `${v}%`);
  const tiles: [string, string, string][] = [
    ["本周互相想再见", String(m.mutualThisWeek), `累计 ${m.mutualTotal} 对（北极星）`],
    ["成局率", show(m.formRate), `${m.formedCount} / ${m.pastCount} 个到点的饭局`],
    ["到场率", show(m.attendanceRate), "扣除被举报缺席"],
    ["饭后选择完成率", show(m.ratingRate), "已结束饭局的成员"],
    ["30 天复约率", show(m.repeat30Rate), `${m.repeatEligible} 人可计算`],
    ["用户", String(userCount), `${profiled} 人填了资料`],
  ];

  return (
    <div>
      <h1 className="h-display mb-4 text-3xl font-bold">管理后台</h1>
      <Notice params={params} />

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
