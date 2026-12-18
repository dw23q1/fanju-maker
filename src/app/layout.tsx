import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BottomNav, Container, LangSwitch, SideNav } from "@/components/Shell";
import { Icon } from "@/components/Icon";
import { LoginModal } from "@/components/LoginModal";
import { LogoMark } from "@/components/Logo";
import { Avatar } from "@/components/ui";
import { devLoginEnabled, getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLang } from "@/lib/i18n";
import { t } from "@/lib/lang";
import { oauthEnabled } from "@/lib/oauth";
import "./globals.css";

export const metadata: Metadata = {
  title: "有局 · 悉尼",
  description: "吃饭、学习、运动、出去玩，在悉尼凑一个局；结束后互相想再见，就成了搭子。",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, lang] = await Promise.all([getCurrentUser(), getLang()]);
  const L = t(lang);
  const oauth = oauthEnabled();
  // 铃铛上的小红点：有人邀请你参加还没开始的局
  const invited = user
    ? await db.meetupInvite.count({
        where: {
          userId: user.id,
          meetup: { cancelled: false, members: { none: { userId: user.id, cancelledAt: null } }, OR: [{ startsAt: null }, { startsAt: { gt: new Date() } }] },
        },
      })
    : 0;
  const labels = { home: L.home, post: L.post, me: L.me, mainNav: L.mainNav, language: L.language };
  const logo = (
    <Link href="/meetups" className="flex items-end gap-1">
      <LogoMark height={30} className="text-accent" />
      <span className="pb-px text-[13px] leading-none text-muted">{L.city}</span>
    </Link>
  );

  return (
    <html lang={lang === "en" ? "en" : "zh-CN"}>
      <body className="min-h-dvh antialiased">
        <div className="lg:flex">
          <aside className="sticky top-0 hidden h-dvh w-[272px] shrink-0 flex-col gap-12 overflow-y-auto py-8 pl-9 pr-8 lg:flex">
            <div className="px-4">{logo}</div>
            <SideNav labels={labels} />
            <div className="mt-auto flex flex-col gap-5 px-4">
              <p className="text-xs leading-[1.9] text-muted">
                {L.rules}
                <br />
                {L.privacy}
                <br />
                {L.feedback}
              </p>
              <Suspense>
                <LangSwitch lang={lang} label={L.language} />
              </Suspense>
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <header className="sticky top-0 z-20 bg-white/95 backdrop-blur">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)_minmax(0,1fr)] lg:gap-4 lg:pb-4 lg:pl-4 lg:pr-10 lg:pt-6">
                {/* 手机版不放 logo，搜索框占满，留出呼吸感 */}
                <div aria-hidden="true" className="hidden lg:block" />
                <form action="/meetups" role="search" className="flex h-11 items-center gap-2.5 rounded-full bg-sesame px-4 text-muted">
                  <Icon name="search" size={18} stroke={2} />
                  <label htmlFor="q" className="sr-only">{L.search}</label>
                  <input id="q" name="q" type="search" placeholder={L.search} className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted" />
                </form>
                <div className="flex items-center justify-end gap-2 lg:gap-3">
                  {user ? (
                    <>
                      <Link href="/me#activity" aria-label={invited ? `${L.notifications} (${invited})` : L.notifications} className="relative grid size-11 place-items-center rounded-full text-ink hover:bg-sesame">
                        <Icon name="bell" />
                        {invited > 0 && <span className="absolute right-2.5 top-2 size-2.5 rounded-full border-2 border-white bg-accent" />}
                      </Link>
                      <Link href="/me" aria-label={L.profile} className="hidden sm:block">
                        <Avatar name={user.nickname ?? "?"} url={user.avatarUrl} size={36} />
                      </Link>
                    </>
                  ) : (
                    <Link href="/login" className="btn px-5">{L.login}</Link>
                  )}
                </div>
              </div>
            </header>
            <main className="px-5 pb-28 pt-2 lg:pb-12 lg:pl-4 lg:pr-10">
              <Container>{children}</Container>
            </main>
          </div>
        </div>
        <BottomNav labels={labels} />
        {!user && <LoginModal lang={lang} google={oauth.google} apple={oauth.apple} dev={devLoginEnabled()} />}
      </body>
    </html>
  );
}
