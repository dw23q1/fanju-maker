import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { BottomNav, Container, LangSwitch, SideNav } from "@/components/Shell";
import { Icon } from "@/components/Icon";
import { LoginModal } from "@/components/LoginModal";
import { Wordmark } from "@/components/Logo";
import { appUrl, devLoginEnabled, getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLang } from "@/lib/i18n";
import { inAppBrowser } from "@/lib/inApp";
import { t } from "@/lib/lang";
import { oauthEnabled } from "@/lib/oauth";
import { BRAND } from "@/lib/share";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const text =
    lang === "en"
      ? { title: "Smalltable · Sydney", description: "Small meetups in Sydney for careers, study and shared goals. See who you're meeting before you go." }
      : { title: "小桌 · 悉尼", description: "在悉尼约一个有目的的小局：改简历、模拟面试、学习小组、行业分享。见面前先了解对方在做什么。" };
  return {
    ...text,
    metadataBase: new URL(appUrl()),
    openGraph: { ...text, siteName: BRAND[lang].name, type: "website", images: [{ url: `/api/og?lang=${lang}`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, lang] = await Promise.all([getCurrentUser(), getLang()]);
  const L = t(lang);
  const oauth = oauthEnabled();
  // 铃铛上的小红点：有没读的通知
  const unread = user ? await db.notification.count({ where: { userId: user.id, readAt: null } }) : 0;
  const labels = { home: L.home, post: L.post, me: L.me, mainNav: L.mainNav, language: L.language };
  const logo = (
    <Link href="/meetups" className="flex items-end gap-1">
      <Wordmark lang={lang} height={30} className="text-accent" />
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
                <Link href="/rules" className="hover:text-ink">{L.rules}</Link>
                <br />
                <Link href="/privacy" className="hover:text-ink">{L.privacy}</Link>
                <br />
                <Link href="/feedback" className="hover:text-ink">{L.feedback}</Link>
              </p>
              <Suspense>
                <LangSwitch lang={lang} label={L.language} />
              </Suspense>
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <header className="sticky top-0 z-20 bg-cream/90 backdrop-blur">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)_minmax(0,1fr)] lg:gap-4 lg:pb-4 lg:pl-4 lg:pr-10 lg:pt-6">
                {/* 手机版不放 logo，搜索框占满，留出呼吸感 */}
                <div aria-hidden="true" className="hidden lg:block" />
                <form action="/meetups" role="search" className="flex h-11 items-center gap-2.5 rounded-control border border-line bg-paper px-4 text-muted focus-within:border-ink">
                  <Icon name="search" size={18} stroke={2} />
                  <label htmlFor="q" className="sr-only">{L.search}</label>
                  <input id="q" name="q" type="search" placeholder={L.search} className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted" />
                </form>
                <div className="flex items-center justify-end gap-2 lg:gap-3">
                  {user ? (
                    // 右上角只放铃铛；“我”在侧栏和手机底栏里
                    <Link href="/notifications" aria-label={unread ? `${L.notifications} (${unread})` : L.notifications} className="relative grid size-11 place-items-center rounded-full text-ink hover:bg-sesame">
                      <Icon name="bell" />
                      {unread > 0 && <span className="absolute right-2.5 top-2 size-2.5 rounded-full border-2 border-white bg-accent" />}
                    </Link>
                  ) : (
                    <Link href="/login" className="btn px-5">{L.login}</Link>
                  )}
                </div>
              </div>
            </header>
            <main className="px-5 pb-10 pt-2 lg:pb-12 lg:pl-4 lg:pr-10">
              <Container>{children}</Container>
            </main>
            {/* 手机版没有侧栏，规则、隐私、反馈和语言切换放在页面最下面 */}
            <footer className="flex flex-col items-center gap-4 px-5 pb-28 text-[13px] text-muted lg:hidden">
              <p className="flex gap-5">
                <Link href="/rules">{L.rules}</Link>
                <Link href="/privacy">{L.privacy}</Link>
                <Link href="/feedback">{L.feedback}</Link>
              </p>
              <Suspense>
                <LangSwitch lang={lang} label={L.language} center />
              </Suspense>
            </footer>
          </div>
        </div>
        <BottomNav labels={labels} />
        {!user && <LoginModal lang={lang} inApp={inAppBrowser((await headers()).get("user-agent"))} google={oauth.google} apple={oauth.apple} dev={devLoginEnabled()} />}
      </body>
    </html>
  );
}
