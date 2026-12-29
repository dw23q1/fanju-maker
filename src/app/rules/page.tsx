import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { ABSENCE_LIMIT, AUTO_DEPART_HOURS } from "@/lib/constants";
import { getLang } from "@/lib/i18n";

const COPY = {
  zh: {
    title: "社区规则",
    updated: "更新于 2026 年 12 月 29 日",
    intro: "小桌是和不认识的人见面的地方。下面几条是为了让每个人都敢来、来了不白跑。",
    sections: [
      ["谁可以用", ["年满 18 岁。", "用你自己的真人照片和真实情况。冒充别人的账号会被停用。"]],
      ["发起局", ["写清楚这个局是做什么的、在哪、几点。", "线下只能约在公共场所，例如图书馆、咖啡馆、校园。不要约在住处或酒店房间。", "要花钱的提前写明，默认各付各的。", "不能用来卖课、拉保险、招代理、传销、借贷或收介绍费。", "不能组织赌博、违法活动，或有明显人身危险的活动。"]],
      ["参加局", [`发起人发车后，或开始前 ${AUTO_DEPART_HOURS} 小时，名单就定了。这之后退出会记一次缺席。`, `没到场，同桌可以报告缺席。累计 ${ABSENCE_LIMIT} 次后，暂时不能报名陌生人的局。记错了可以在“我”的局履历里申诉。`, "没有得到所有人同意，不要录音、录像，也不要把别人的照片和聊天内容发出去。"]],
      ["怎么相处", ["不骚扰、不歧视、不威胁。对方说不，就停下。", "别人没主动给联系方式，不要反复要。"]],
      ["遇到问题", ["在对方的资料卡上点“举报 / 拉黑”。举报后你们不会再出现在同一个局里，对方不会收到通知。", "举报由人工查看。情况属实，我们会限制或停用对方的账号。", "有人身危险时先离开，并拨打 000（澳大利亚紧急电话）。小桌不是紧急服务，不能代替报警。"]],
      ["请你知道", ["我们不核实每个人的身份，也不到现场。见面前请看看对方的资料，把去哪里、见谁告诉一个朋友。"]],
    ],
    more: "发现规则没写到的问题？",
    cta: "告诉我们",
  },
  en: {
    title: "Community rules",
    updated: "Updated 29 December 2026",
    intro: "Smalltable is for meeting people you don't know yet. These rules are here so everyone feels safe coming, and nobody shows up for nothing.",
    sections: [
      ["Who can use it", ["You must be 18 or older.", "Use a real photo of yourself and true details. Accounts that pretend to be someone else will be closed."]],
      ["Posting a plan", ["Say what it's for, where it is and when.", "In-person plans must be in public places, such as a library, a cafe or on campus. Not at a home or in a hotel room.", "If it costs money, say so up front. By default everyone pays their own way.", "No selling courses or insurance, recruiting agents, pyramid schemes, lending, or charging for introductions.", "No gambling, nothing illegal, and nothing with an obvious risk of injury."]],
      ["Joining a plan", [`The list is final once the host says it's on, or ${AUTO_DEPART_HOURS} hours before the start. Leaving after that counts as an absence.`, `If you don't show up, others can report it. After ${ABSENCE_LIMIT} absences you can't join plans with new people for a while. If it's a mistake, appeal from the log on your Me page.`, "Don't record audio or video, or share other people's photos or messages, unless everyone agrees."]],
      ["How we treat each other", ["No harassment, discrimination or threats. When someone says no, stop.", "If someone hasn't offered their contact details, don't keep asking."]],
      ["If something goes wrong", ["Use “Report or block” on the person's card. You won't be in the same plan again, and they aren't told.", "A person reads every report. If it's true, we limit or close the account.", "If you're in danger, leave first and call 000 (Australian emergency line). Smalltable is not an emergency service."]],
      ["Please know", ["We don't verify everyone's identity and we aren't there in person. Read people's profiles before you meet, and tell a friend where you're going and who you're meeting."]],
    ],
    more: "Something these rules don't cover?",
    cta: "Tell us",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Community rules · Smalltable" : "社区规则 · 小桌" };
}

export default async function RulesPage() {
  const C = COPY[await getLang()];
  return (
    <TextPage title={C.title} updated={C.updated} intro={C.intro} sections={C.sections}>
      <p className="mt-8 text-[15px]">{C.more} <Link href="/feedback" className="font-bold text-chili underline underline-offset-4">{C.cta}</Link></p>
    </TextPage>
  );
}
