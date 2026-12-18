import "server-only";

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** 发邮件。没配置 RESEND_API_KEY 时只打印到服务器日志（本地开发用）。 */
export async function sendEmail(to: string, subject: string, lines: string[], link?: { href: string; label: string }) {
  const key = process.env.RESEND_API_KEY;
  const html =
    lines.map((l) => `<p>${escape(l)}</p>`).join("") +
    (link ? `<p><a href="${escape(link.href)}" style="color:#c8441b;font-weight:bold">${escape(link.label)}</a></p>` : "") +
    `<p style="color:#888;font-size:12px">不想收到这类邮件，可以在“我的资料”里关闭邮件通知。</p>`;
  if (!key) {
    console.log(`\n[邮件] 收件人 ${to}｜${subject}\n${lines.join("\n")}${link ? `\n${link.href}` : ""}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "饭局 <noreply@example.com>", to, subject, html }),
  });
  if (!res.ok) throw new Error(`发送邮件失败：${res.status} ${await res.text()}`);
}

export async function sendLoginEmail(to: string, link: string) {
  await sendEmail(to, "你的饭局登录链接", ["点击下面的链接登录，15 分钟内有效。", "如果不是你本人操作，忽略这封邮件即可。"], {
    href: link,
    label: "登录",
  });
}
