import Link from "next/link";
import { after } from "next/server";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLang } from "@/lib/i18n";
import type { Lang } from "@/lib/lang";

type Row = Awaited<ReturnType<typeof load>>[number];
type Item = { key: string; type: string; meetupId: string | null; title: string; actors: { nickname: string | null; avatarUrl: string | null }[]; at: Date; unread: boolean };

const load = (userId: string) =>
  db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 80,
    include: { meetup: { select: { title: true } }, actor: { select: { nickname: true, avatarUrl: true } } },
  });

// 同一个局里“有人加入”合并成一条：阿杰、Mia 等 3 人加入了你的局
function group(rows: Row[]): Item[] {
  const items: Item[] = [];
  const joined = new Map<string, Item>();
  for (const r of rows) {
    const base = { type: r.type, meetupId: r.meetupId, title: r.meetup?.title ?? "", at: r.createdAt, unread: !r.readAt };
    if (r.type === "JOINED" && r.meetupId) {
      const g = joined.get(r.meetupId);
      if (g) {
        if (r.actor) g.actors.push(r.actor);
        g.unread ||= !r.readAt;
        continue;
      }
      const item = { ...base, key: r.id, actors: r.actor ? [r.actor] : [] };
      joined.set(r.meetupId, item);
      items.push(item);
    } else items.push({ ...base, key: r.id, actors: r.actor ? [r.actor] : [] });
  }
  return items;
}

const TEXT: Record<Lang, Record<string, (names: string, n: number) => string>> = {
  zh: {
    JOINED: (names, n) => (n > 2 ? `${names} 等 ${n} 人加入了你的局` : `${names} 加入了你的局`),
    INVITED: (names) => `${names} 邀请你参加`,
    FORMED: (names, n) => (n ? `${names} 发车了，看看一起去的人` : "发车了，看看一起去的人"),
    TIME: (names) => `${names} 定好了时间`,
    VOTE: (names) => `${names} 发起了时间投票，去选一下`,
    CANCELLED: (names) => `${names} 取消了这个局`,
    ENDED: () => "局结束了，选一下下次还想见到谁",
  },
  en: {
    JOINED: (names, n) => (n > 2 ? `${names} and ${n - 2} ${n === 3 ? "other" : "others"} joined your plan` : `${names} joined your plan`),
    INVITED: (names) => `${names} invited you`,
    FORMED: (names, n) => (n ? `${names} closed signups. See who's going` : "Signups closed. See who's going"),
    TIME: (names) => `${names} set the time`,
    VOTE: (names) => `${names} started a time poll`,
    CANCELLED: (names) => `${names} cancelled this plan`,
    ENDED: () => "It's over. Who would you like to meet again?",
  },
};

function ago(d: Date, lang: Lang) {
  const min = Math.max(1, Math.round((Date.now() - d.getTime()) / 60000));
  if (lang === "en") return min < 60 ? `${min}m` : min < 1440 ? `${Math.round(min / 60)}h` : `${Math.round(min / 1440)}d`;
  return min < 60 ? `${min} 分钟前` : min < 1440 ? `${Math.round(min / 60)} 小时前` : `${Math.round(min / 1440)} 天前`;
}

export default async function NotificationsPage() {
  const user = await requireUser("/notifications");
  const [lang, rows] = await Promise.all([getLang(), load(user.id)]);
  const items = group(rows);
  // 打开就算已读；这一次仍然显示哪些是新的
  if (rows.some((r) => !r.readAt)) after(() => db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } }));

  return (
    <div className="pt-2">
      <h1 className="mb-6 text-[28px] font-black">{lang === "en" ? "Notifications" : "通知"}</h1>
      {items.length ? (
        <ul className="panel divide-y divide-line px-5">
          {items.map((it) => {
            const sep = lang === "en" ? ", " : "、";
            const names = it.actors.slice(0, 2).map((a) => a.nickname ?? "?").join(sep) || (lang === "en" ? "Someone" : "有人");
            const text = (TEXT[lang][it.type] ?? (() => ""))(names, it.actors.length);
            const system = !it.actors.length;
            return (
              <li key={it.key}>
                <Link href={it.meetupId ? `/meetups/${it.meetupId}` : "#"} className="-mx-3 flex items-center gap-3.5 rounded-2xl px-3 py-4 hover:bg-sesame/60">
                  <span className="relative shrink-0">
                    {system ? (
                      <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent"><Icon name="bell" /></span>
                    ) : (
                      <span className="flex">
                        {it.actors.slice(0, 2).map((a, i) => (
                          <span key={i} className={i ? "-ml-4 rounded-full ring-2 ring-white" : ""}>
                            <Avatar name={a.nickname ?? "?"} url={a.avatarUrl} size={44} />
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[15px] ${it.unread ? "font-bold text-ink" : "text-[#3a3a3c]"}`}>{text}</span>
                    <span className="mt-0.5 block truncate text-sm text-muted">
                      {it.title ? (lang === "en" ? `“${it.title}” ` : `「${it.title}」 `) : ""}
                      {ago(it.at, lang)}
                    </span>
                  </span>
                  {it.unread && <span aria-label={lang === "en" ? "New" : "新"} className="size-2.5 shrink-0 rounded-full bg-accent" />}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="panel px-5 py-16 text-center text-sm text-muted">
          {lang === "en" ? "Nothing yet. When someone joins your plan or invites you, it shows up here." : "还没有通知。有人加入你的局、邀请你，或者局有变化时，会出现在这里。"}
        </p>
      )}
    </div>
  );
}
