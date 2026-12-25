// 排时间线用的现成步骤。只是常见做法的建议，用户都能改；不写数字结论，也不承诺结果。
import { GOAL_TITLE_MAX } from "./goals";

type Lang = "zh" | "en";
type Plan = {
  key: string;
  stages: string[];
  /** 用户自己写的目标里出现这些词，就用这一套步骤 */
  match: RegExp;
  zh: { title: string; steps: string[] };
  en: { title: string; steps: string[] };
};

export const PLANS: Plan[] = [
  {
    key: "ielts", stages: ["UNI", "PG"], match: /雅思|托福|ielts|toefl|\bpte\b/i,
    zh: { title: "把雅思考到 7 分", steps: ["做一套真题，看清现在几分", "找到一起练口语的人", "每周写两篇作文，找人改", "做完三套整套模考", "报名去考"] },
    en: { title: "get IELTS 7", steps: ["Do a past paper to see where I stand", "Find someone to practise speaking with", "Write two essays a week and get feedback", "Finish three full mock tests", "Book and sit the test"] },
  },
  {
    key: "intern", stages: ["UNI", "PG"], match: /实习|intern/i,
    zh: { title: "拿到一个实习", steps: ["选出想投的 5 家公司", "改好一版简历", "找人帮我看一遍简历", "投出前 5 份申请", "练 3 次模拟面试", "去面试"] },
    en: { title: "land an internship", steps: ["Pick 5 companies to apply to", "Get my résumé ready", "Have someone review my résumé", "Send the first 5 applications", "Do 3 mock interviews", "Go to the interviews"] },
  },
  {
    key: "gradschool", stages: ["UNI"], match: /申请.*(研|硕|博)|考研|保研|grad school|master|phd/i,
    zh: { title: "申请上研究生", steps: ["列出想申的学校和要求", "考完要用的语言考试", "找好推荐人", "写完个人陈述", "找人改一遍文书", "交出全部申请"] },
    en: { title: "get into grad school", steps: ["List schools and what they ask for", "Pass the language test I need", "Line up my referees", "Write my personal statement", "Get someone to edit it", "Send every application"] },
  },
  {
    key: "thesis", stages: ["PG"], match: /论文|thesis|dissertation/i,
    zh: { title: "写完毕业论文", steps: ["定下题目，和导师聊一次", "读完最重要的文献", "写出提纲", "写完初稿", "和同学互相看一遍", "改完提交"] },
    en: { title: "finish my thesis", steps: ["Settle the topic with my supervisor", "Read the key papers", "Write the outline", "Finish the first draft", "Swap drafts with a classmate", "Revise and submit"] },
  },
  {
    key: "people", stages: ["UNI"], match: /同专业|认识.*(朋友|同学)|交.*朋友|make friends|in my major/i,
    zh: { title: "认识 5 个同专业的人", steps: ["参加一个同专业的局", "自己发起一个自习局", "和聊得来的人再约一次", "定下每周一起自习的时间"] },
    en: { title: "meet 5 people in my major", steps: ["Join a meetup in my major", "Host a study session myself", "Meet again with someone I clicked with", "Settle on a weekly study time"] },
  },
  {
    key: "promotion", stages: ["WORK"], match: /升职|晋升|升一?级|promot/i,
    zh: { title: "升一次职", steps: ["问清楚升职看什么", "接下一个有分量的项目", "每个月找经理要一次反馈", "整理好自己做成的事", "正式提出来"] },
    en: { title: "get promoted", steps: ["Ask what promotion depends on", "Take on a project that matters", "Get feedback from my manager monthly", "Write up what I've delivered", "Make the ask"] },
  },
  {
    key: "switch", stages: ["JOB", "WORK"], match: /转行|转到|转去|switch|change career/i,
    zh: { title: "转行", steps: ["选定想转去的岗位", "和 3 个做这行的人聊聊", "补上最缺的一项技能", "做出一个能拿出手的作品", "投出前 5 份申请"] },
    en: { title: "switch careers", steps: ["Choose the role I want", "Talk to 3 people who do it", "Learn the skill I'm missing most", "Make one piece of work I can show", "Send the first 5 applications"] },
  },
  {
    key: "interview", stages: ["JOB"], match: /面试|interview/i,
    zh: { title: "练好面试", steps: ["整理常被问到的 10 个问题", "写好自己的 5 段经历", "找搭子练第一次", "互换角色，当一次面试官", "练到不看稿也能讲"] },
    en: { title: "get good at interviews", steps: ["List 10 questions that come up a lot", "Write out 5 stories of my own", "Do a first practice with a partner", "Swap roles and play the interviewer", "Practise until I need no notes"] },
  },
  {
    key: "network", stages: ["WORK"], match: /同行|人脉|network|my field/i,
    zh: { title: "认识更多同行", steps: ["想好最想认识哪类人", "参加一个行业分享局", "约一位前辈喝咖啡", "自己发起一个同行小局", "定下每个月见一次"] },
    en: { title: "know more people in my field", steps: ["Decide who I most want to meet", "Join an industry talk", "Have coffee with someone senior", "Host a small meetup for my field", "Settle on a monthly catch-up"] },
  },
  {
    key: "customers", stages: ["FOUNDER"], match: /付费|客户|用户|customer|users/i,
    zh: { title: "找到前 10 个付费用户", steps: ["写清楚产品给谁用", "和 10 个这样的人聊", "请 3 个人试用", "定一个价格，开口收钱", "问付了钱的人为什么买"] },
    en: { title: "find my first 10 paying customers", steps: ["Write down who it's for", "Talk to 10 of those people", "Get 3 of them to try it", "Set a price and ask for it", "Ask those who paid why they did"] },
  },
  {
    key: "product", stages: ["FOUNDER"], match: /产品|上线|mvp|product|launch/i,
    zh: { title: "做出第一版产品", steps: ["写下要解决的一个问题", "和 5 个有这个问题的人聊", "画出最小的版本", "做出来", "请 5 个人用，看他们卡在哪"] },
    en: { title: "ship a first version", steps: ["Write down the one problem to solve", "Talk to 5 people who have it", "Sketch the smallest version", "Build it", "Watch 5 people use it"] },
  },
  {
    key: "cofounder", stages: ["FOUNDER"], match: /合伙人|联合创始|co-?founder/i,
    zh: { title: "找到合伙人", steps: ["写下我缺哪方面的人", "参加一个创业的局", "和 3 个人聊各自想做什么", "一起做一个两周的小项目", "谈好分工和股份"] },
    en: { title: "find a co-founder", steps: ["Write down what I'm missing", "Join a founders' meetup", "Talk to 3 people about what they want", "Do a two-week project together", "Agree on roles and equity"] },
  },
  {
    key: "job", stages: ["PG", "JOB"], match: /工作|offer|全职|求职|\bjob\b/i,
    zh: { title: "找到一份工作", steps: ["选定方向和目标岗位", "改好简历", "和 3 个在这行的人聊聊", "投出前 10 份申请", "练 3 次模拟面试", "拿到 offer"] },
    en: { title: "find a job", steps: ["Choose a direction and target roles", "Get my résumé ready", "Talk to 3 people in the field", "Send the first 10 applications", "Do 3 mock interviews", "Get an offer"] },
  },
];

const GENERIC = {
  zh: ["找一个做成过的人聊聊", "列出要做的几件事", "先做最小的一件", "找人一起做，互相盯着", "做完，看看还差什么"],
  en: ["Talk to someone who has done it", "List what needs doing", "Do the smallest thing first", "Find someone to do it with", "Finish, then see what's missing"],
};

/** 这个状态下常见的几个目标，给用户直接点。 */
export const suggestGoals = (stage: string, lang: Lang) => PLANS.filter((p) => p.stages.includes(stage)).map((p) => p[lang].title);

/** 按目标里的词找一套现成步骤；找不到就给通用的，known 为 false。 */
export function suggestSteps(title: string, lang: Lang): { steps: string[]; known: boolean } {
  const p = PLANS.find((x) => x.zh.title === title || x.en.title === title) ?? PLANS.find((x) => x.match.test(title));
  return p ? { steps: p[lang].steps, known: true } : { steps: GENERIC[lang], known: false };
}

export const MAX_STEPS = 12;

/** 表单交上来的步骤：去掉空的，现在这一步之前的都算做完。current 是去空之前的序号，等于长度表示全做完了。 */
export function planSteps(raw: string[], current: number): { title: string; done: boolean }[] {
  return raw
    .map((s, i) => ({ title: s.trim().slice(0, GOAL_TITLE_MAX), done: i < current }))
    .filter((s) => s.title)
    .slice(0, MAX_STEPS);
}
