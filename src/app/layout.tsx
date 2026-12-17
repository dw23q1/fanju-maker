import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "搭子饭局 · 悉尼",
  description: "选口味、区域和预算，凑一桌 4–6 人的饭局；吃完互相想再见，就成了饭友。",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fbf6ee" };

const NAV = [
  { href: "/meetups", label: "饭局广场", icon: "🍜" },
  { href: "/match", label: "帮我凑局", icon: "🎲" },
  { href: "/meetups/new", label: "发起", icon: "＋" },
  { href: "/friends", label: "饭友", icon: "🤝" },
  { href: "/me", label: "我的", icon: "🙂" },
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="zh-CN">
      <body className="min-h-dvh antialiased">
        <header className="sticky top-0 z-20 border-b border-line bg-cream/90 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
            <Link href={user ? "/meetups" : "/"} className="h-display text-xl font-bold tracking-wide">
              搭子饭局<span className="ml-1 text-chili">·</span>
              <span className="ml-1 text-sm font-normal text-muted">悉尼</span>
            </Link>
            {user ? (
              <nav className="hidden gap-5 text-sm sm:flex">
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} className="text-muted hover:text-ink">
                    {n.label}
                  </Link>
                ))}
              </nav>
            ) : (
              <Link href="/login" className="btn-ghost">
                登录
              </Link>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 pb-28 pt-5 sm:pb-12">{children}</main>
        {user && (
          <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur sm:hidden">
            <div className="mx-auto grid max-w-3xl grid-cols-5 text-center text-[11px] text-muted">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="flex flex-col items-center gap-0.5 py-2">
                  <span className={n.icon === "＋" ? "grid size-7 place-items-center rounded-full bg-chili text-base font-bold text-white" : "text-lg leading-7"}>
                    {n.icon}
                  </span>
                  {n.label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </body>
    </html>
  );
}
