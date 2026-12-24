import Link from "next/link";
import { blockUser, reportNoShow, reportUser } from "@/app/actions";
import { Avatar } from "./ui";

export type CardMember = {
  id: string;
  nickname: string;
  avatarUrl: string | null;
  ageRange: string | null;
  bio: string | null;
  tags: string[];
  school: string | null;
  major: string | null;
  common: string[];
  confirmed: boolean;
  isHost: boolean;
};

export function MemberCard({ m, meetupId, isMe, canReportNoShow }: { m: CardMember; meetupId: string; isMe: boolean; canReportNoShow: boolean }) {
  return (
    <div className="card relative">
      <div className="flex gap-3">
        <Avatar name={m.nickname} url={m.avatarUrl} size={52} />
        <div className="min-w-0 flex-1">
          <p className="font-bold">
            <Link href={`/u/${m.id}`} className="hover:underline">{m.nickname}</Link>
            {isMe && <span className="ml-1 text-xs font-normal text-muted">（我）</span>}
            {m.isHost && <span className="chip ml-2">发起人</span>}
          </p>
          <p className="text-xs text-muted">
            {[m.ageRange, m.school, m.major].filter(Boolean).join(" · ")}
          </p>
          {m.bio && <p className="mt-1.5 text-sm">{m.bio}</p>}
          <div className="mt-2 flex flex-wrap gap-1">
            {m.tags.map((t) => <span key={t} className="chip">{t}</span>)}
          </div>
          {!isMe && m.common.length > 0 && (
            <p className="mt-2 text-xs text-jade">你们的共同点：{m.common.join("、")}</p>
          )}
        </div>
      </div>
      {!isMe && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs text-muted">举报 / 拉黑</summary>
          <div className="mt-2 space-y-2">
            {canReportNoShow && (
              <form action={reportNoShow.bind(null, meetupId, m.id)}>
                <button className="btn-ghost w-full text-xs">TA 没来（记一次缺席）</button>
              </form>
            )}
            <form action={reportUser} className="space-y-2">
              <input type="hidden" name="reportedId" value={m.id} />
              <input type="hidden" name="meetupId" value={meetupId} />
              <input name="note" placeholder="发生了什么（选填）" className="field text-xs" />
              <button className="btn-ghost w-full text-xs text-red-700">举报并拉黑</button>
            </form>
            <form action={blockUser}>
              <input type="hidden" name="blockedId" value={m.id} />
              <input type="hidden" name="back" value={`/meetups/${meetupId}`} />
              <button className="btn-ghost w-full text-xs">只拉黑，以后不同桌</button>
            </form>
          </div>
        </details>
      )}
    </div>
  );
}
