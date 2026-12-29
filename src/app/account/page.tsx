import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/SubmitButton";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { MEAL_DURATION_HOURS } from "@/lib/constants";
import { db } from "@/lib/db";
import { getLang } from "@/lib/i18n";
import { deleteMyAccount } from "./actions";

const COPY = {
  zh: {
    title: "注销账号",
    as: (e: string) => `当前账号：${e}`,
    gone: "会马上删除，不能恢复",
    goneItems: ["登录信息、照片和资料", "目标、时间线和收获", "留言、投票，以及你和别人的“想再见”选择"],
    kept: "会留下",
    keptItems: ["你参加过的局仍在别人的记录里，你的名字显示为“已注销”", "涉及你的举报记录，用来处理安全问题"],
    upcoming: (n: number) => `你发起的 ${n} 个还没结束的局会取消，我们会通知加入的人。`,
    sure: "我知道注销后不能恢复",
    go: "注销账号",
    back: "先不注销",
  },
  en: {
    title: "Delete my account",
    as: (e: string) => `Logged in as ${e}`,
    gone: "Deleted straight away, for good",
    goneItems: ["Your login details, photo and profile", "Your goals, timeline and takeaways", "Your messages, votes, and “meet again” choices between you and others"],
    kept: "What stays",
    keptItems: ["Plans you went to stay in other people's history, with your name shown as deleted", "Reports that involve you, so we can deal with safety issues"],
    upcoming: (n: number) => `${n === 1 ? "1 plan you're hosting that isn't over" : `${n} plans you're hosting that aren't over`} will be cancelled, and we'll tell the people who joined.`,
    sure: "I know this can't be undone",
    go: "Delete my account",
    back: "Keep my account",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Delete account · Smalltable" : "注销账号 · 小桌" };
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [params, user, lang] = await Promise.all([searchParams, requireUser("/account"), getLang()]);
  const C = COPY[lang];
  const now = new Date();
  const hosting = await db.meetup.count({
    where: { hostId: user.id, cancelled: false, members: { some: { userId: { not: user.id }, cancelledAt: null } }, OR: [{ startsAt: null }, { startsAt: { gt: new Date(now.getTime() - MEAL_DURATION_HOURS * 3600000) } }] },
  });
  const list = (items: string[]) => <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
  return (
    <div>
      <h1 className="text-[28px] font-black leading-tight">{C.title}</h1>
      {user.email && <p className="mb-5 mt-1 text-[15px] text-muted">{C.as(user.email)}</p>}
      <Notice params={params} lang={lang} />
      <div className="panel p-5 sm:p-8">
        <h2 className="text-[17px] font-bold">{C.gone}</h2>
        {list(C.goneItems)}
        <h2 className="mt-7 text-[17px] font-bold">{C.kept}</h2>
        {list(C.keptItems)}
        {hosting > 0 && <p className="mt-7 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{C.upcoming(hosting)}</p>}
        <form action={deleteMyAccount} className="mt-8 border-t border-line pt-6">
          <label className="flex items-start gap-3 text-[15px]">
            <input type="checkbox" name="sure" required className="mt-1 size-4 accent-chili" />
            {C.sure}
          </label>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <SubmitButton className="btn-ghost !text-red-700">{C.go}</SubmitButton>
            <Link href="/me" className="btn-link">{C.back}</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
