import Link from "next/link";
import { blockUser, reportNoShow, reportUser } from "@/app/actions";
import type { Lang } from "@/lib/lang";
import { Avatar } from "./ui";

const COPY = {
  zh: { me: "（我）", host: "发起人", common: "你们的共同点：", sep: "、", menu: "举报 / 拉黑", noShow: "TA 没来（记一次缺席）", note: "发生了什么（选填）", report: "举报并拉黑", block: "只拉黑，以后不同桌" },
  en: { me: " (me)", host: "Host", common: "In common: ", sep: ", ", menu: "Report or block", noShow: "They didn't show up (counts as an absence)", note: "What happened (optional)", report: "Report and block", block: "Just block, never in the same plan again" },
};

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

export function MemberCard({ m, lang, meetupId, isMe, canReportNoShow }: { m: CardMember; lang: Lang; meetupId: string; isMe: boolean; canReportNoShow: boolean }) {
  const C = COPY[lang];
  return (
    <div className="card relative">
      <div className="flex gap-3">
        <Avatar name={m.nickname} url={m.avatarUrl} size={52} />
        <div className="min-w-0 flex-1">
          <p className="font-bold">
            <Link href={`/u/${m.id}`} className="hover:underline">{m.nickname}</Link>
            {isMe && <span className="ml-1 text-xs font-normal text-muted">{C.me}</span>}
            {m.isHost && <span className="chip ml-2">{C.host}</span>}
          </p>
          <p className="text-xs text-muted">
            {[m.ageRange, m.school, m.major].filter(Boolean).join(" · ")}
          </p>
          {m.bio && <p className="mt-1.5 text-sm">{m.bio}</p>}
          <div className="mt-2 flex flex-wrap gap-1">
            {m.tags.map((t) => <span key={t} className="chip">{t}</span>)}
          </div>
          {!isMe && m.common.length > 0 && (
            <p className="mt-2 text-xs text-jade">{C.common}{m.common.join(C.sep)}</p>
          )}
        </div>
      </div>
      {!isMe && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs text-muted">{C.menu}</summary>
          <div className="mt-2 space-y-2">
            {canReportNoShow && (
              <form action={reportNoShow.bind(null, meetupId, m.id)}>
                <button className="btn-ghost w-full text-xs">{C.noShow}</button>
              </form>
            )}
            <form action={reportUser} className="space-y-2">
              <input type="hidden" name="reportedId" value={m.id} />
              <input type="hidden" name="meetupId" value={meetupId} />
              <input name="note" placeholder={C.note} aria-label={C.note} className="field text-xs" />
              <button className="btn-ghost w-full text-xs text-red-700">{C.report}</button>
            </form>
            <form action={blockUser}>
              <input type="hidden" name="blockedId" value={m.id} />
              <input type="hidden" name="back" value={`/meetups/${meetupId}`} />
              <button className="btn-ghost w-full text-xs">{C.block}</button>
            </form>
          </div>
        </details>
      )}
    </div>
  );
}
