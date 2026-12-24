import type { Metadata } from "next";

export const metadata: Metadata = { title: "隐私政策 · 小桌" };

const SECTIONS: [string, string[]][] = [
  [
    "我们收集什么",
    [
      "登录信息：你的邮箱；用 Google 或 Apple 登录时，还有对方提供的名字和头像。",
      "你填写的资料：昵称、年龄段、学校和专业、一句话介绍、兴趣标签、口味和忌口、预算、常去区域、头像。",
      "使用记录：你发起或报名的饭局、投票、留言、对同桌的“想再见”选择、举报和缺席记录。",
      "你写下的目标（现在的状态、想做成的事、每一步）和每个局后的收获。",
    ],
  ],
  [
    "用来做什么",
    [
      "帮你找到和组成饭局，并在成局、饭局结束时发邮件提醒你（可在“我的资料”里关闭）。",
      "向同一饭局的成员展示你的资料卡，方便大家认识。目标默认会一起展示，可以在“我”页关掉；参加过几次局默认不展示，要你自己打开。",
      "处理举报、缺席和申诉，维护社区安全。",
    ],
  ],
  [
    "不会做什么",
    [
      "不出售你的个人信息，不用于广告。",
      "“想再见”的选择不会告诉对方，只有双方都选了才会互相成为搭子。至少 3 个人选过之后，你会看到“几个人想再见你”的总数，不会告诉你是谁。",
      "局后的收获只有你自己能看到。",
    ],
  ],
  [
    "存储与第三方",
    [
      "数据存放在 Neon（数据库）和 Vercel（网站托管），邮件经 Resend 发送，登录经 Google / Apple 完成。",
    ],
  ],
  ["删除你的数据", ["如需删除账号和全部数据，用注册邮箱联系网站管理员，我们会在 30 天内处理。"]],
];

export default function PrivacyPage() {
  return (
    <article className="space-y-6">
      <div>
        <h1 className="h-display text-2xl font-bold">隐私政策</h1>
        <p className="mt-1 text-sm text-muted">更新于 2026 年 12 月 24 日</p>
      </div>
      {SECTIONS.map(([title, items]) => (
        <section key={title}>
          <h2 className="mb-2 font-bold">{title}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
            {items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
