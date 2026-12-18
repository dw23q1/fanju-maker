import { redirect } from "next/navigation";
import { devLogin, emailLogin } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Notice } from "@/components/ui";
import { devLoginEnabled, getCurrentUser } from "@/lib/auth";
import { oauthEnabled } from "@/lib/oauth";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const next = params.next?.startsWith("/") ? params.next : "/meetups";
  if (await getCurrentUser()) redirect(next);
  const oauth = oauthEnabled();
  return (
    <div className="mx-auto max-w-sm pt-6">
      <h1 className="h-display mb-1 text-3xl font-bold">登录</h1>
      <p className="mb-6 text-sm text-muted">不用手机号。第一次登录后需要填一份简单资料才能报名饭局。</p>
      <Notice params={params} />
      <div className="space-y-3">
        <a href={`/api/auth/google?next=${encodeURIComponent(next)}`} className={`btn-ghost w-full py-3 ${oauth.google ? "" : "pointer-events-none opacity-40"}`}>
          用 Google 登录{oauth.google ? "" : "（未配置）"}
        </a>
        <a href={`/api/auth/apple?next=${encodeURIComponent(next)}`} className={`btn-ghost w-full py-3 ${oauth.apple ? "" : "pointer-events-none opacity-40"}`}>
          用 Apple 登录{oauth.apple ? "" : "（未配置）"}
        </a>
      </div>
      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />或用邮箱<span className="h-px flex-1 bg-line" />
      </div>
      <form action={emailLogin} className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <input name="email" type="email" required placeholder="you@student.unsw.edu.au" className="field" />
        <SubmitButton className="btn w-full py-3">发送登录链接</SubmitButton>
      </form>
      <p className="mt-4 text-center text-xs text-muted">
        登录即表示你同意我们的<a href="/privacy" className="underline">隐私政策</a>
      </p>
      {devLoginEnabled() && (
        <form action={devLogin} className="mt-8 rounded-2xl border border-dashed border-chili/40 p-4">
          <p className="mb-2 text-xs font-semibold text-chili">开发模式：输入任意邮箱直接登录（上线前关闭 ENABLE_DEV_LOGIN）</p>
          <input type="hidden" name="next" value={next} />
          <div className="flex gap-2">
            <input name="email" type="email" required placeholder="test1@example.com" className="field" />
            <SubmitButton className="btn-ghost shrink-0">登录</SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}
