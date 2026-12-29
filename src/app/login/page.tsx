import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { devLogin, emailLogin } from "@/app/actions";
import { OpenInBrowser } from "@/components/OpenInBrowser";
import { SubmitButton } from "@/components/SubmitButton";
import { Notice } from "@/components/ui";
import { devLoginEnabled, getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { inAppBrowser } from "@/lib/inApp";
import { oauthEnabled } from "@/lib/oauth";
import { safePath } from "@/lib/profile";

const COPY = {
  zh: {
    title: "登录小桌", sub: "不用手机号。第一次使用需要上传一张本人照片、填一份简单资料。",
    google: "用 Google 登录", apple: "用 Apple 登录", notSet: "（未配置）", other: "其他登录方式", email: "邮箱", send: "发送登录链接到邮箱",
    terms: ["登录即表示你年满 18 岁，并同意", "社区规则", "和", "隐私政策", "。"],
    dev: "开发模式：输入任意邮箱直接登录（上线前关闭 ENABLE_DEV_LOGIN）", login: "登录", help: "登录不了？告诉我们",
  },
  en: {
    title: "Log in to Smalltable", sub: "No phone number needed. The first time, you'll add a real photo of yourself and a short profile.",
    google: "Log in with Google", apple: "Log in with Apple", notSet: " (not set up)", other: "Other ways to log in", email: "Email", send: "Email me a login link",
    terms: ["By logging in you confirm you're 18 or older and agree to the ", "community rules", " and ", "privacy policy", "."],
    dev: "Dev mode: log in with any email", login: "Log in", help: "Can't log in? Tell us",
  },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const next = safePath(params.next);
  if (await getCurrentUser()) redirect(next);
  const oauth = oauthEnabled();
  const lang = await getLang();
  const C = COPY[lang];
  const inApp = inAppBrowser((await headers()).get("user-agent"));
  return (
    <div className="mx-auto max-w-sm pt-6">
      <h1 className="mb-1 text-3xl font-black">{C.title}</h1>
      <p className="mb-6 text-sm text-muted">{C.sub}</p>
      <Notice params={params} lang={lang} />
      {inApp ? (
        <OpenInBrowser lang={lang} app={inApp} next={next} />
      ) : (
      <a
        href={`/api/auth/google?next=${encodeURIComponent(next)}`}
        aria-disabled={!oauth.google}
        className={`btn w-full gap-2 py-3 text-base ${oauth.google ? "" : "pointer-events-none opacity-40"}`}
      >
        {C.google}{oauth.google ? "" : C.notSet}
      </a>
      )}
      <details className="mt-6 text-sm">
        <summary className="cursor-pointer text-center text-muted hover:text-ink">{C.other}</summary>
        <div className="mt-4 space-y-3">
          {oauth.apple && (
            <a href={`/api/auth/apple?next=${encodeURIComponent(next)}`} className="btn-ghost w-full py-3">{C.apple}</a>
          )}
          <form action={emailLogin} className="space-y-3">
            <input type="hidden" name="next" value={next} />
            <label htmlFor="email" className="sr-only">{C.email}</label>
            <input id="email" name="email" type="email" required placeholder="you@student.unsw.edu.au" className="field" />
            <SubmitButton className="btn-ghost w-full py-3">{C.send}</SubmitButton>
          </form>
        </div>
      </details>
      <p className="mt-6 text-center text-xs leading-relaxed text-muted">
        {C.terms[0]}<a href="/rules" className="underline">{C.terms[1]}</a>{C.terms[2]}<a href="/privacy" className="underline">{C.terms[3]}</a>{C.terms[4]}
      </p>
      <p className="mt-2 text-center text-xs"><a href="/feedback" className="text-muted underline">{C.help}</a></p>
      {devLoginEnabled() && (
        <form action={devLogin} className="mt-8 rounded-2xl border border-dashed border-chili/40 p-4">
          <p className="mb-2 text-xs font-semibold text-chili">{C.dev}</p>
          <input type="hidden" name="next" value={next} />
          <div className="flex gap-2">
            <input name="email" type="email" required placeholder="test1@example.com" className="field" />
            <SubmitButton className="btn-ghost shrink-0">{C.login}</SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}
