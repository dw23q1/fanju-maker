import Link from "next/link";
import { cancelMatch, requestMatch } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Empty, Notice, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { AREAS, GROUP_MIN } from "@/lib/constants";
import { db } from "@/lib/db";
import { parseList } from "@/lib/json";
import { formatTime, upcomingSlots } from "@/lib/time";

export default async function MatchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const user = await requireUser("/match");
  const slots = upcomingSlots();
  const myRequests = await db.matchRequest.findMany({ where: { userId: user.id, slot: { gte: new Date() } }, orderBy: { slot: "asc" } });
  const counts = await db.matchRequest.groupBy({ by: ["slot"], where: { slot: { in: slots }, meetupId: null }, _count: true });
  const waiting = new Map(counts.map((c) => [c.slot.getTime(), c._count]));
  const taken = new Set(myRequests.map((r) => r.slot.getTime()));

  return (
    <div>
      <h1 className="h-display mb-1 text-3xl font-bold">帮我凑局</h1>
      <p className="mb-5 text-sm text-muted">
        报名一个固定时段，系统按你的口味、区域和预算，把同一时段报名的人凑成 {GROUP_MIN}–6 人一桌，并选好餐厅。凑够人后会出现在“我的饭局”里，记得确认出席。
      </p>
      <Notice params={params} />

      {myRequests.length > 0 && (
        <Section title="我的报名">
          <div className="space-y-2">
            {myRequests.map((r) => (
              <div key={r.id} className="card flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{formatTime(r.slot)}</p>
                  <p className="text-sm text-muted">{r.area} · {r.meetupId ? "已成局" : `等待中，同时段还有 ${Math.max(0, (waiting.get(r.slot.getTime()) ?? 1) - 1)} 人在等`}</p>
                </div>
                {r.meetupId ? (
                  <Link href={`/meetups/${r.meetupId}`} className="btn">去看看</Link>
                ) : (
                  <form action={cancelMatch.bind(null, r.id)}>
                    <button className="btn-link">取消</button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="报名时段">
        {slots.length ? (
          <form action={requestMatch} className="card space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              {slots.map((s, i) => (
                <label key={s.getTime()} className={`flex cursor-pointer items-center justify-between rounded-xl border border-line px-3 py-2.5 has-[:checked]:border-chili has-[:checked]:bg-orange-50 ${taken.has(s.getTime()) ? "opacity-50" : ""}`}>
                  <span className="flex items-center gap-2">
                    <input type="radio" name="slot" value={s.getTime()} defaultChecked={i === 0} disabled={taken.has(s.getTime())} className="accent-chili" />
                    <span className="font-semibold">{formatTime(s)}</span>
                  </span>
                  <span className="text-xs text-muted">{taken.has(s.getTime()) ? "已报名" : `${waiting.get(s.getTime()) ?? 0} 人在等`}</span>
                </label>
              ))}
            </div>
            <div>
              <label className="label" htmlFor="area">想在哪个区域吃</label>
              <select id="area" name="area" required defaultValue={parseList(user.areas)[0] ?? ""} className="field">
                <option value="" disabled>请选择</option>
                {AREAS.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
            <SubmitButton className="btn w-full py-3">报名</SubmitButton>
            <p className="text-xs text-muted">口味和预算用你资料里的设置。<Link className="underline" href="/profile?next=/match">去修改</Link></p>
          </form>
        ) : (
          <Empty>最近没有可报名的时段。</Empty>
        )}
      </Section>
    </div>
  );
}
