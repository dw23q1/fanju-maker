import { NewMeetupForm } from "@/components/NewMeetupForm";
import { Notice } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { getFriendIds } from "@/lib/social";
import { getLang } from "@/lib/i18n";
import { templateOf } from "@/lib/templates";
import { bandsOf, daysOf, parseSlots } from "@/lib/slots";

export default async function NewMeetupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const one = (k: string) => (Array.isArray(raw[k]) ? raw[k][0] : raw[k]) as string | undefined;
  const params = { invite: one("invite"), again: one("again"), private: one("private"), error: one("error") };
  const picked = ([] as string[]).concat(raw.pick ?? []);
  // 从时间线的某一步带来的标题、选好的模板：登录或填资料后回来还在
  const title = one("title")?.slice(0, 40);
  const template = title ? undefined : templateOf(one("tpl"))?.key;
  const user = await requireProfile(title ? `/meetups/new?title=${encodeURIComponent(title)}` : template ? `/meetups/new?tpl=${template}` : "/meetups/new");
  const friendIds = await getFriendIds(user.id);
  const friends = await db.user.findMany({ where: { id: { in: friendIds } }, select: { id: true, nickname: true, avatarUrl: true } });
  // “再约一次”：沿用上一次饭局的餐厅，并默认勾选那桌里的搭子
  const again = params.again
    ? await db.meetup.findFirst({ where: { id: params.again, members: { some: { userId: user.id } } }, include: { members: true } })
    : null;
  const preselected = [
    ...(params.invite ?? "").split(",").filter(Boolean),
    ...picked,
    ...(again?.members.map((x) => x.userId).filter((uid) => friendIds.includes(uid)) ?? []),
  ];
  const lang = await getLang();
  const pref = parseSlots(user.prefSlots);
  const en = lang === "en";
  return (
    <div>
      <h1 className="mb-1 text-3xl font-black">{preselected.length || again ? (en ? "Meet again" : "再约一次") : en ? "Post a plan" : "发起一个局"}</h1>
      <p className="mb-5 text-sm text-muted">
        {en ? "Resume swaps, mock interviews, study groups, industry talks: say what it's for. In-person plans must be in public places." : "改简历、模拟面试、学习小组、行业分享都可以，写清楚想聊什么。线下只能约在公共场所。"}
      </p>
      <Notice params={params} lang={lang} />
      <NewMeetupForm
        lang={lang}
        me={{ nickname: user.nickname, avatarUrl: user.avatarUrl }}
        prefDays={daysOf(pref)}
        prefBands={bandsOf(pref)}
        categories={CATEGORIES}
        defaultCategory={again?.category ?? (CATEGORIES.some((c) => c.key === one("cat")) ? one("cat") : undefined)}
        defaultTemplate={again ? undefined : template}
        friends={friends.map((f) => ({ ...f, nickname: f.nickname ?? (en ? "Friend" : "朋友") }))}
        preselected={preselected}
        defaultPrivate={Boolean(preselected.length || again || params.private)}
        defaultTitle={again ? en ? `${again.title} (again)` : `${again.title}（再聚）` : title}
        defaultRestaurant={again?.restaurant}
        defaultAddress={again?.address}
      />
    </div>
  );
}
