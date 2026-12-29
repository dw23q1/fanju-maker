import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { getLang } from "@/lib/i18n";

const COPY = {
  zh: {
    title: "隐私政策",
    updated: "更新于 2026 年 12 月 29 日",
    sections: [
      ["我们收集什么", [
        "登录信息：你的邮箱；用 Google 或 Apple 登录时，还有对方提供的名字和头像。",
        "你填写的资料：昵称、年龄段、照片、一句话介绍、兴趣标签、常有空的时间、学校和专业。早期版本填过的口味、预算和常去区域也还保留着。",
        "使用记录：你发起或加入的局、投票、留言、对同桌的“想再见”选择、举报和缺席记录。",
        "你写下的目标、每一步和每个局后的收获。",
        "你提交的反馈，以及你留下的联系方式。",
      ]],
      ["用来做什么", [
        "帮你找到和组成局，并在发车、改时间、取消和结束时提醒你。邮件提醒可以在“我的资料”里关闭。",
        "发车后，向同一个局的人展示你的资料。目标默认会一起展示，可以在“我”页关掉；参加过几次局默认不展示，要你自己打开。",
        "处理举报、缺席和申诉，维护社区安全。",
      ]],
      ["谁能看到什么", [
        "没登录的人能看到公开的局：标题、时间、地点、说明，以及参加者的昵称，看不到照片。分享链接的预览图上只有标题、时间和地点。",
        "“想再见”的选择不会告诉对方，只有双方都选了才会互相成为搭子。至少 3 个人选过之后，你会看到“几个人想再见你”的总数，不会告诉你是谁。",
        "局后的收获只有你自己能看到。",
        "不出售你的个人信息，不用于广告。",
      ]],
      ["存储与第三方", [
        "数据存放在 Neon（数据库）和 Vercel（网站托管），服务器在新加坡。",
        "邮件经 Resend 发送，登录经 Google 或 Apple 完成。发起局填地址时，你输入的文字会发给 Google 地图来给出建议。",
      ]],
      ["删除你的数据", [
        "你可以随时自己注销账号。注销后，你的登录信息、资料、照片、目标、收获、留言、投票和“想再见”选择会马上从网站上删除，不能恢复。",
        "你参加过的局会留在别人的记录里，你的名字显示为“已注销”。涉及你的举报记录会保留，用来处理安全问题。",
      ]],
    ],
    del: "注销账号",
    ask: "有隐私方面的问题",
  },
  en: {
    title: "Privacy policy",
    updated: "Updated 29 December 2026",
    sections: [
      ["What we collect", [
        "Login details: your email address, and the name and picture Google or Apple gives us if you use them to log in.",
        "What you put in your profile: name, age range, photo, one-line intro, interests, usual free times, school and major. If you used an early version, we also still hold the food, budget and area preferences you gave then.",
        "What you do here: plans you post or join, votes, messages, who you chose to meet again, reports and absences.",
        "The goal and steps you write down, and your takeaways after each plan.",
        "Feedback you send, and any contact details you leave with it.",
      ]],
      ["What we use it for", [
        "Helping you find and run plans, and telling you when one is on, changes time, is cancelled or ends. You can turn emails off in your profile.",
        "Showing your profile to the people in the same plan once it's on. Your goal is shown too unless you turn that off on your Me page. How many plans you've been to is hidden unless you turn it on.",
        "Handling reports, absences and appeals, and keeping people safe.",
      ]],
      ["Who can see what", [
        "People who aren't logged in can see public plans: the title, time, place, notes and the names of people going, but not photos. Link previews show only the title, time and place.",
        "Nobody is told that you chose to meet them again unless they chose you too. Once at least 3 people have answered, you see how many want to meet you again, not who.",
        "Only you can see your takeaways.",
        "We don't sell your personal information or use it for ads.",
      ]],
      ["Storage and other services", [
        "Data is stored with Neon (database) and Vercel (hosting), on servers in Singapore.",
        "Emails go through Resend, and logins through Google or Apple. When you type an address for a plan, the text is sent to Google Maps to suggest places.",
      ]],
      ["Deleting your data", [
        "You can delete your account yourself at any time. Your login details, profile, photo, goals, takeaways, messages, votes and “meet again” choices are removed from the site straight away and can't be brought back.",
        "Plans you went to stay in other people's history, with your name shown as deleted. Reports that involve you are kept so we can deal with safety issues.",
      ]],
    ],
    del: "Delete my account",
    ask: "Ask a privacy question",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Privacy policy · Smalltable" : "隐私政策 · 小桌" };
}

export default async function PrivacyPage() {
  const C = COPY[await getLang()];
  return (
    <TextPage title={C.title} updated={C.updated} sections={C.sections}>
      <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/account" className="btn-link">{C.del}</Link>
        <Link href="/feedback" className="btn-link">{C.ask}</Link>
      </p>
    </TextPage>
  );
}
