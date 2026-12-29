import "server-only";
import type { Lang } from "./lang";

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const OPT_OUT: Record<Lang, string> = {
  zh: "不想收到这类邮件，可以在“我的资料”里关闭邮件通知。",
  en: "Don't want these emails? Turn off email notifications in your profile.",
};

type Mail = { subject: string; lines: string[]; link?: { href: string; label: string }; footer?: string };

/** 发邮件。没配置 RESEND_API_KEY 时只打印到服务器日志（本地开发用）。 */
export async function sendEmail(to: string, { subject, lines, link, footer }: Mail) {
  const key = process.env.RESEND_API_KEY;
  const html =
    lines.map((l) => `<p>${escape(l)}</p>`).join("") +
    (link ? `<p><a href="${escape(link.href)}" style="color:#0a66c2;font-weight:bold">${escape(link.label)}</a></p>` : "") +
    (footer ? `<p style="color:#888;font-size:12px">${escape(footer)}</p>` : "");
  if (!key) {
    console.log(`\n[邮件] 收件人 ${to}｜${subject}\n${lines.join("\n")}${link ? `\n${link.href}` : ""}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "小桌 <noreply@example.com>", to, subject, html }),
  });
  if (!res.ok) throw new Error(`发送邮件失败：${res.status} ${await res.text()}`);
}

/** 通知类邮件，末尾带上怎么关闭。 */
export const sendNotice = (to: string, lang: Lang, mail: Mail) => sendEmail(to, { ...mail, footer: OPT_OUT[lang] });

export async function sendLoginEmail(to: string, href: string, lang: Lang) {
  await sendEmail(
    to,
    lang === "en"
      ? { subject: "Your Smalltable login link", lines: ["Use the link below to log in. It works for 15 minutes.", "If you didn't ask for this, you can ignore this email."], link: { href, label: "Log in" } }
      : { subject: "你的小桌登录链接", lines: ["点击下面的链接登录，15 分钟内有效。", "如果不是你本人操作，忽略这封邮件即可。"], link: { href, label: "登录" } },
  );
}
