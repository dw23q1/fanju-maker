import { markFeedbackDone } from "@/app/feedback/actions";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";
import { Empty, Section } from "./ui";

/** 管理后台里还没处理的反馈。 */
export async function FeedbackList() {
  const rows = await db.feedback.findMany({ where: { doneAt: null }, include: { user: { select: { nickname: true } } }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <Section title={`反馈（${rows.length}）`}>
      <div id="feedback" className="space-y-2">
        {rows.length === 0 && <Empty>没有待处理的反馈。</Empty>}
        {rows.map((r) => (
          <div key={r.id} className="card text-sm">
            <p className="text-xs text-muted">{formatDate(r.createdAt)} · {r.user?.nickname ?? "未登录"}{r.contact ? ` · ${r.contact}` : ""}</p>
            <p className="mt-1 whitespace-pre-line">{r.body}</p>
            <form action={markFeedbackDone.bind(null, r.id)} className="mt-2"><button className="btn-ghost text-xs">处理完了</button></form>
          </div>
        ))}
      </div>
    </Section>
  );
}
