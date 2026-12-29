import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryOf } from "@/lib/constants";
import { demoCards } from "@/lib/demo";
import { Icon } from "./Icon";
import { Avatar } from "./ui";
import { formatCardTime } from "@/lib/time";

const COPY = {
  zh: { banner: "这是示例帖子，用来展示小桌上的局长什么样。", cta: "发起一个类似的局", host: "发起人", joined: (n: number) => `${n} 人已加入`, who: "谁会来", online: "线上", example: "示例" },
  en: { banner: "This is an example post, to show what plans look like here.", cta: "Post a plan like this", host: "Host", joined: (n: number) => `${n} joined`, who: "Who's coming", online: "Online", example: "Example" },
};

/** 示例卡片的详情页：和真实详情页同样的版式，底部引导去发起（Daniel 2026-12-20：点示例不应直接跳到发起页）。 */
export function DemoDetail({ id, lang }: { id: string; lang: "zh" | "en" }) {
  const m = demoCards().find((d) => d.id === id);
  if (!m) notFound();
  const C = COPY[lang];
  const cat = categoryOf(m.category);
  return (
    <div className="grid gap-8 pt-1 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-6">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="flex aspect-[4/3] w-full flex-col justify-between rounded-3xl p-6 sm:aspect-[4/5] sm:p-10 lg:aspect-auto lg:h-[min(calc(100dvh-140px),760px)]" style={{ background: cat.tint }}>
          <div className="flex items-center justify-between text-sm font-medium text-[#3a3a3c]">
            <span>{cat[lang]}</span>
            <span className="rounded-full bg-white/60 px-3 py-1 text-xs">{C.example}</span>
          </div>
          <p className="text-[28px] font-black leading-[1.12] tracking-tight text-ink sm:text-[52px]">{m.title}</p>
        </div>
      </div>
      <div className="min-w-0 pb-24 lg:self-start lg:rounded-3xl lg:border lg:border-line lg:bg-paper lg:p-7">
        <div className="flex items-center gap-3">
          <Avatar name={m.host.nickname ?? "?"} size={40} />
          <div>
            <p className="text-[15px] font-bold">{m.host.nickname}</p>
            <p className="text-xs text-muted">{C.host}</p>
          </div>
        </div>
        <h1 className="mt-6 text-[26px] font-black leading-snug">{m.title}</h1>
        <ul className="mt-5 space-y-3.5 text-[15px]">
          <li className="flex gap-3"><Icon name="clock" size={20} className="mt-0.5 shrink-0 text-muted" />{m.startsAt && formatCardTime(m.startsAt, lang)}</li>
          <li className="flex gap-3"><Icon name={m.isOnline ? "screen" : "pin"} size={20} className="mt-0.5 shrink-0 text-muted" />{m.isOnline ? `${C.online} · ${m.restaurant}` : `${m.restaurant} · ${m.area}`}</li>
          <li className="flex gap-3"><Icon name="users" size={20} className="mt-0.5 shrink-0 text-muted" />{C.joined(m.people.length)}</li>
        </ul>
        <section className="mt-8 border-t border-line pt-6">
          <h2 className="mb-4 text-[15px] font-bold">{C.who}</h2>
          <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-5">
            {m.people.map((p, i) => (
              <li key={i} className="flex flex-col items-center gap-1.5 text-center">
                <Avatar name={p.nickname ?? "?"} size={48} />
                <span className="w-full truncate text-xs text-[#3a3a3c]">{p.nickname}</span>
              </li>
            ))}
          </ul>
        </section>
        <div className="mt-8 rounded-2xl bg-sesame p-5">
          <p className="text-sm text-[#3a3a3c]">{C.banner}</p>
          <Link href={m.template ? `/meetups/new?tpl=${m.template}` : `/meetups/new?cat=${m.category}`} className="btn mt-4 h-12 w-full text-base">{C.cta}</Link>
        </div>
      </div>
    </div>
  );
}
