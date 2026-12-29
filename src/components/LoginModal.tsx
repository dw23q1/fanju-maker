"use client";

import { useEffect, useRef, useState } from "react";
import { devLogin, emailLogin } from "@/app/actions";
import type { Lang } from "@/lib/lang";
import { Wordmark } from "./Logo";
import { OpenInBrowser } from "./OpenInBrowser";
import { SubmitButton } from "./SubmitButton";

// 访客点这些地方时不跳页面，而是弹出登录框（像小红书那样，背景变暗）
const GATED = [/^\/login(\?|$)/, /^\/meetups\/new/, /^\/meetups\/(?!demo-)[^/?#]+/, /^\/me(\/|\?|#|$)/, /^\/profile/, /^\/friends/, /^\/match/, /^\/account/, /^\/notifications/];

const COPY = {
  zh: {
    title: "登录后查看更多",
    sub: "不用手机号。第一次登录要上传一张本人照片。",
    google: "用 Google 继续",
    apple: "用 Apple 继续",
    other: "用邮箱登录",
    send: "发送登录链接",
    terms: ["继续即表示你年满 18 岁，并同意", "社区规则", "和", "隐私政策", "。"],
    close: "关闭",
    dev: "开发模式：任意邮箱直接登录",
    notSet: "（未配置）",
  },
  en: {
    title: "Log in to see more",
    sub: "No phone number needed. You'll add a real photo of yourself the first time.",
    google: "Continue with Google",
    apple: "Continue with Apple",
    other: "Log in with email",
    send: "Send login link",
    terms: ["By continuing you confirm you're 18 or older and agree to the ", "community rules", " and ", "privacy policy", "."],
    close: "Close",
    dev: "Dev mode: log in with any email",
    notSet: " (not set up)",
  },
};

export function LoginModal({ lang, inApp, google, apple, dev }: { lang: Lang; inApp: { zh: string; en: string } | null; google: boolean; apple: boolean; dev: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [next, setNext] = useState("/meetups");
  const [showEmail, setShowEmail] = useState(false);
  const C = COPY[lang];

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.origin !== location.origin) return;
      const path = a.pathname + a.search + a.hash;
      if (!GATED.some((re) => re.test(path))) return;
      // 捕获阶段拦下，Next 的 <Link> 就不会再跳转
      e.preventDefault();
      e.stopPropagation();
      const wanted = a.pathname === "/login" ? new URLSearchParams(a.search).get("next") ?? location.pathname + location.search : path;
      setNext(wanted.startsWith("/") && !wanted.startsWith("//") ? wanted : "/meetups");
      setShowEmail(false);
      ref.current?.showModal();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="login-title"
      onClick={(e) => e.target === ref.current && close()}
      className="login-dialog m-auto w-[min(92vw,400px)] rounded-3xl bg-white p-0 text-ink shadow-[0_24px_80px_rgba(29,29,31,0.22)]"
    >
      <div className="relative px-8 pb-7 pt-9 text-center">
        <button type="button" onClick={close} aria-label={C.close} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-muted hover:bg-sesame hover:text-ink">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <Wordmark lang={lang} height={34} className="mx-auto text-accent" />
        <h2 id="login-title" className="mt-5 text-xl font-black">{C.title}</h2>
        <p className="mt-1.5 text-sm text-muted">{C.sub}</p>

        <div className="mt-7 space-y-3">
          {inApp ? (
            <OpenInBrowser lang={lang} app={inApp} next={next} />
          ) : (
          <a
            href={`/api/auth/google?next=${encodeURIComponent(next)}`}
            aria-disabled={!google}
            className={`flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-ink text-[15px] font-bold text-white hover:bg-black ${google ? "" : "pointer-events-none opacity-40"}`}
          >
            <GoogleG />
            {C.google}
            {google ? "" : C.notSet}
          </a>
          )}
          {apple && (
            <a href={`/api/auth/apple?next=${encodeURIComponent(next)}`} className="flex h-12 w-full items-center justify-center rounded-full border border-line text-[15px] font-bold hover:bg-sesame">
              {C.apple}
            </a>
          )}
          {showEmail ? (
            <form action={emailLogin} className="space-y-3 pt-1 text-left">
              <input type="hidden" name="next" value={next} />
              <label htmlFor="login-email" className="sr-only">Email</label>
              <input id="login-email" name="email" type="email" required autoFocus placeholder="you@student.unsw.edu.au" className="field" />
              <SubmitButton className="btn-ghost w-full py-3">{C.send}</SubmitButton>
            </form>
          ) : (
            <button type="button" onClick={() => setShowEmail(true)} className="h-12 w-full rounded-full border border-line text-[15px] font-bold hover:bg-sesame">
              {C.other}
            </button>
          )}
        </div>

        {dev && (
          <form action={devLogin} className="mt-5 rounded-2xl border border-dashed border-chili/40 p-3 text-left">
            <p className="mb-2 text-xs font-semibold text-chili">{C.dev}</p>
            <input type="hidden" name="next" value={next} />
            <div className="flex gap-2">
              <input name="email" type="email" required placeholder="test1@example.com" aria-label="Email" className="field" />
              <SubmitButton className="btn-ghost shrink-0">OK</SubmitButton>
            </div>
          </form>
        )}

        <p className="mt-6 text-xs leading-relaxed text-muted">{C.terms[0]}<a href="/rules" className="underline">{C.terms[1]}</a>{C.terms[2]}<a href="/privacy" className="underline">{C.terms[3]}</a>{C.terms[4]}</p>
      </div>
    </dialog>
  );
}

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
