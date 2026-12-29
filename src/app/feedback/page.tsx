import type { Metadata } from "next";
import { SubmitButton } from "@/components/SubmitButton";
import { Notice } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { sendFeedback } from "./actions";

const COPY = {
  zh: {
    title: "反馈建议",
    sub: "哪里不好用、登录不了、想要什么，都可以写在这里。不登录也能提交。",
    body: "想说什么",
    ph: "例如：我点了加入，但是没有反应",
    contact: "怎么联系你（选填）",
    contactPh: "邮箱或微信号，需要回复时才用",
    send: "提交",
    safety: "要举报某个人，请在 TA 的资料卡上点“举报 / 拉黑”，这样我们能直接看到是哪个局。",
  },
  en: {
    title: "Feedback",
    sub: "Something broken, can't log in, or missing something? Tell us here. You don't need an account.",
    body: "Your message",
    ph: "For example: I tapped Join and nothing happened",
    contact: "How to reach you (optional)",
    contactPh: "Email, only used if we need to reply",
    send: "Send",
    safety: "To report a person, use “Report or block” on their card. That way we can see which plan it was.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Feedback · Smalltable" : "反馈建议 · 小桌" };
}

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [params, user, lang] = await Promise.all([searchParams, getCurrentUser(), getLang()]);
  const C = COPY[lang];
  return (
    <div>
      <h1 className="text-[28px] font-black leading-tight">{C.title}</h1>
      <p className="mb-5 mt-1 text-[15px] text-muted">{C.sub}</p>
      <Notice params={params} lang={lang} />
      <form action={sendFeedback} className="panel space-y-5 p-5 sm:p-8">
        <div>
          <label className="label" htmlFor="body">{C.body}</label>
          <textarea id="body" name="body" required maxLength={1000} rows={5} placeholder={C.ph} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="contact">{C.contact}</label>
          <input id="contact" name="contact" maxLength={100} defaultValue={user?.email ?? ""} placeholder={C.contactPh} className="field" />
        </div>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <SubmitButton className="btn h-12 w-full text-base">{C.send}</SubmitButton>
        <p className="text-sm text-muted">{C.safety}</p>
      </form>
    </div>
  );
}
