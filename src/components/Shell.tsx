"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { setLang } from "@/app/actions";
import { Icon } from "./Icon";

type Labels = { home: string; post: string; me: string; mainNav: string; language: string };

const isActive = (pathname: string, href: string) =>
  href === "/meetups" ? pathname === "/meetups" : pathname === href || pathname.startsWith(`${href}/`);

/** 电脑版左侧栏的三项导航：首页 / 发起 / 我（手机版底栏同样三项、同样顺序）。 */
export function SideNav({ labels }: { labels: Labels }) {
  const pathname = usePathname();
  const items = [
    { href: "/meetups", label: labels.home, icon: "home" as const },
    { href: "/meetups/new", label: labels.post, icon: "plus" as const, primary: true },
    { href: "/me", label: labels.me, icon: "user" as const },
  ];
  return (
    <nav aria-label={labels.mainNav} className="flex flex-col gap-2">
      {items.map((it) => {
        const active = isActive(pathname, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3.5 rounded-xl border px-4 py-2.5 text-base ${active ? "border-line bg-paper font-bold text-ink" : "border-transparent text-[#3a3a3c] hover:bg-sesame"}`}
          >
            {it.primary ? (
              <span className="grid size-[30px] place-items-center rounded-lg bg-accent text-white">
                <Icon name={it.icon} size={18} stroke={2.4} />
              </span>
            ) : (
              <span className="grid size-[30px] place-items-center">
                <Icon name={it.icon} stroke={active ? 2.2 : 1.8} />
              </span>
            )}
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** 手机版底栏：＋在正中间，所以只放三项。 */
export function BottomNav({ labels }: { labels: Labels }) {
  const pathname = usePathname();
  const tab = (href: string, label: string, icon: "home" | "user") => {
    const active = isActive(pathname, href);
    return (
      <Link href={href} aria-current={active ? "page" : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${active ? "font-bold text-ink" : "text-muted"}`}>
        <Icon name={icon} stroke={active ? 2.2 : 1.8} />
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label={labels.mainNav} className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-3 items-center">
        {tab("/meetups", labels.home, "home")}
        <Link href="/meetups/new" aria-label={labels.post} className="mx-auto grid h-9 w-14 place-items-center rounded-xl bg-accent text-white">
          <Icon name="plus" size={20} stroke={2.4} />
        </Link>
        {tab("/me", labels.me, "user")}
      </div>
    </nav>
  );
}

/** 首页广场用整宽瀑布流，其他页面保持窄栏方便阅读和填表。 */
export function Container({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const wide = pathname === "/meetups";
  const detail = /^\/meetups\/(?!new)[^/]+$/.test(pathname);
  return <div className={wide ? "w-full" : detail ? "mx-auto w-full max-w-[1120px]" : pathname === "/profile" ? "mx-auto w-full max-w-4xl" : pathname === "/me" || pathname === "/friends" || pathname.startsWith("/u/") ? "mx-auto w-full max-w-[960px]" : "mx-auto w-full max-w-3xl"}>{children}</div>;
}

/** 左下角的中文 / EN 切换：只切界面文字和对应的广场。 */
export function LangSwitch({ lang, label, center = false }: { lang: "zh" | "en"; label: string; center?: boolean }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const back = `${pathname}${search ? `?${search}` : ""}`;
  const btn = (value: "zh" | "en", text: string) => (
    <button
      name="lang"
      value={value}
      aria-pressed={lang === value}
      className={`rounded-control-inner px-3.5 py-1.5 ${lang === value ? "bg-white font-bold text-ink" : "text-muted hover:text-ink"}`}
    >
      {text}
    </button>
  );
  return (
    <form action={setLang} role="group" aria-label={label} className={`inline-flex ${center ? "self-center" : "self-start"} rounded-control bg-sesame p-[3px] text-[13px]`}>
      <input type="hidden" name="back" value={back} />
      {btn("zh", "中文")}
      {btn("en", "EN")}
    </form>
  );
}
