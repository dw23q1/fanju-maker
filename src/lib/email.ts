import "server-only";

/** 发送邮箱登录链接。没配置 RESEND_API_KEY 时只打印到服务器日志（本地开发用）。 */
export async function sendLoginEmail(to: string, link: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`\n[邮箱登录] ${to} 的登录链接（15 分钟内有效）：\n${link}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "饭局 <login@example.com>",
      to,
      subject: "你的饭局登录链接",
      html: `<p>点击下面的链接登录（15 分钟内有效）：</p><p><a href="${link}">${link}</a></p><p>如果不是你本人操作，忽略这封邮件即可。</p>`,
    }),
  });
  if (!res.ok) throw new Error(`发送登录邮件失败：${res.status}`);
}
