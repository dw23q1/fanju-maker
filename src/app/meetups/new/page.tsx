import { NewMeetupForm } from "@/components/NewMeetupForm";
import { Notice } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { AREAS, CUISINES, THEMES } from "@/lib/constants";
import { db } from "@/lib/db";
import { parseList } from "@/lib/json";
import { getFriendIds } from "@/lib/social";

export default async function NewMeetupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const one = (k: string) => (Array.isArray(raw[k]) ? raw[k][0] : raw[k]) as string | undefined;
  const params = { invite: one("invite"), again: one("again"), private: one("private"), error: one("error") };
  const picked = ([] as string[]).concat(raw.pick ?? []);
  const user = await requireProfile("/meetups/new");
  const friendIds = await getFriendIds(user.id);
  const friends = await db.user.findMany({ where: { id: { in: friendIds } }, select: { id: true, nickname: true, avatarUrl: true } });
  // “再约一次”：沿用上一次饭局的餐厅，并默认勾选那桌里的饭友
  const again = params.again
    ? await db.meetup.findFirst({ where: { id: params.again, members: { some: { userId: user.id } } }, include: { members: true } })
    : null;
  const preselected = [
    ...(params.invite ?? "").split(",").filter(Boolean),
    ...picked,
    ...(again?.members.map((x) => x.userId).filter((uid) => friendIds.includes(uid)) ?? []),
  ];
  return (
    <div>
      <h1 className="h-display mb-1 text-3xl font-bold">{preselected.length || again ? "再约一次" : "发起饭局"}</h1>
      <p className="mb-5 text-sm text-muted">你自己订位，大家 AA。饭局只能约在餐厅。</p>
      <Notice params={params} />
      <NewMeetupForm
        areas={AREAS}
        cuisines={CUISINES}
        themes={THEMES}
        friends={friends.map((f) => ({ ...f, nickname: f.nickname ?? "饭友" }))}
        preselected={preselected}
        defaultPrivate={Boolean(preselected.length || again || params.private)}
        defaultArea={again?.area ?? parseList(user.areas)[0]}
        defaultTitle={again ? `${again.title}（再聚）` : undefined}
        defaultRestaurant={again?.restaurant}
        defaultAddress={again?.address}
        defaultCuisine={again?.cuisine ?? undefined}
      />
    </div>
  );
}
