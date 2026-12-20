import Link from "next/link";
import { Avatar, Empty } from "@/components/ui";
import { db } from "@/lib/db";
import { parseList } from "@/lib/json";
import { getFriendIds } from "@/lib/social";
import { formatDate } from "@/lib/time";

/** 饭友列表：/friends 页和“我”页的“饭友”分页共用。 */
export async function FriendsPanel({ user }: { user: { id: string } }) {
  const ids = await getFriendIds(user.id);
  const friends = await db.user.findMany({ where: { id: { in: ids } } });
  // 最近一次一起吃饭
  const shared = await db.meetup.findMany({
    where: {
      cancelled: false,
      AND: [
        { members: { some: { userId: user.id, cancelledAt: null } } },
        { members: { some: { userId: { in: ids }, cancelledAt: null } } },
      ],
    },
    include: { members: { where: { cancelledAt: null } } },
    orderBy: { startsAt: "desc" },
  });
  const lastMet = new Map<string, { date: Date; restaurant: string }>();
  for (const m of shared)
    for (const x of m.members)
      if (m.startsAt && !lastMet.has(x.userId))
        lastMet.set(x.userId, { date: m.startsAt, restaurant: m.restaurant });

  return (
    <>
      {friends.length ? (
        <form action="/meetups/new" className="space-y-3">
          <input type="hidden" name="private" value="1" />
          {friends.map((f) => (
            <label
              key={f.id}
              className="card flex cursor-pointer items-center gap-3 has-[:checked]:border-chili"
            >
              <input
                type="checkbox"
                name="pick"
                value={f.id}
                className="size-4 accent-chili"
              />
              <Avatar name={f.nickname ?? "?"} url={f.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{f.nickname}</p>
                <p className="truncate text-sm text-muted">{f.bio}</p>
                <p className="text-xs text-muted">
                  {parseList(f.tags).join(" · ")}
                  {lastMet.get(f.id) &&
                    ` · 上次 ${formatDate(lastMet.get(f.id)!.date)} 在 ${lastMet.get(f.id)!.restaurant}`}
                </p>
              </div>
              <Link
                href={`/meetups/new?invite=${f.id}`}
                className="btn-ghost shrink-0 text-xs"
              >
                约 TA
              </Link>
            </label>
          ))}
          <PickedSubmit />
        </form>
      ) : (
        <Empty>
          还没有饭友。去
          <Link href="/meetups" className="text-chili underline">
            饭局广场
          </Link>
          报名一顿，吃完双方都选“想再见”就会出现在这里。
        </Empty>
      )}
    </>
  );
}

function PickedSubmit() {
  return (
    <button className="btn sticky bottom-20 w-full py-3 sm:bottom-4">
      约勾选的饭友
    </button>
  );
}
