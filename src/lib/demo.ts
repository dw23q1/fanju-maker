import type { CardItem } from "@/components/ActivityCard";
import { postLang, type Lang } from "./lang";
import type { TemplateKey } from "./templates";

// 示例都带着明确目的（求职、学习、行业分享），每个分类各有一个，和产品定位一致。
// 真实帖子少于 6 个时另起一区显示的示例。人物和活动都是虚构的，页面上会写明并逐张标“示例”；
// 只在这个文件里，不进数据库，所以不影响后台的漏斗、留存和其他指标。点进去是示例详情页（DemoDetail）。
type Demo = Omit<CardItem, "startsAt" | "host" | "people"> & { inDays: number; hour: number; host: string; people: string[]; /** 点“发起类似的局”时套用的模板 */ template?: TemplateKey };

const raw: Demo[] = [
  { id: "demo-1", title: "简历互改 + 面试经验分享", category: "TALK", isOnline: false, restaurant: "UTS Building 2", area: "Ultimo", inDays: 1, hour: 15, host: "Grace", people: ["小A", "Eric", "米粒", "豆豆", "Vic"], template: "job-resume" },
  { id: "demo-2", title: "模拟面试，轮流当面试官", category: "STUDY", isOnline: false, restaurant: "Fisher Library", area: "USYD", inDays: 2, hour: 14, host: "阿杰", people: ["Mia", "糖糖"], template: "job-interview" },
  { id: "demo-3", title: "在四大做审计是什么体验？来问", category: "TALK", isOnline: false, restaurant: "UNSW Business School", area: "Kensington", inDays: 3, hour: 18, host: "小林", people: ["小鱼", "Leo", "安安"] },
  { id: "demo-4", title: "财务建模学习小组，从三张表开始", category: "STUDY", isOnline: false, restaurant: "Law Library", area: "USYD", inDays: 4, hour: 10, host: "Kiki", people: ["周周", "Ray"] },
  { id: "demo-5", title: "喝杯咖啡，聊聊咨询第一年", category: "FOOD", isOnline: false, restaurant: "Barangaroo", area: "CBD", inDays: 2, hour: 12, host: "大卫", people: ["一一", "Tom"] },
  { id: "demo-6", title: "一起参观创业孵化空间", category: "OUTING", isOnline: false, restaurant: "Wynyard", area: "CBD", inDays: 5, hour: 15, host: "老张", people: ["阿瑶", "Sam", "Nina"] },
  { id: "demo-7", title: "创业路演夜，结伴去听", category: "SHOWS", isOnline: false, restaurant: "UTS Startups", area: "Ultimo", inDays: 6, hour: 18, host: "Luna", people: ["小北", "可可"] },
  { id: "demo-8", title: "边走边聊：想转行的人", category: "SPORTS", isOnline: false, restaurant: "Centennial Park", area: "东区", inDays: 3, hour: 8, host: "阿豪", people: ["Ivy"] },
  { id: "demo-9", title: "现金流桌游，玩完聊理财", category: "GAMES", isOnline: false, restaurant: "Town Hall 附近", area: "CBD", inDays: 4, hour: 18, host: "阿May", people: ["橙子", "阿肯"] },
  { id: "demo-10", title: "期末前一起刷 COMP1511", category: "STUDY", isOnline: true, restaurant: "Discord", area: "线上", inDays: 2, hour: 21, host: "码农小王", people: ["Jay"] },
  { id: "demo-11", title: "线上读书会：《置身事内》第三章", category: "TALK", isOnline: true, restaurant: "腾讯会议", area: "线上", inDays: 4, hour: 20, host: "书呆子", people: ["小满", "朵朵"] },
  { id: "demo-12", title: "Case 练习，两人一组", category: "STUDY", isOnline: false, restaurant: "Fisher Library", area: "USYD", inDays: 3, hour: 14, host: "小林", people: ["Kiki", "阿瑶", "Tom"] },
  { id: "demo-13", title: "第一份数据分析工作怎么找", category: "TALK", isOnline: false, restaurant: "Town Hall 附近", area: "CBD", inDays: 5, hour: 18, host: "周周", people: ["米粒", "Leo"] },
  { id: "demo-14", title: "一起写研究生申请文书", category: "STUDY", isOnline: false, restaurant: "UNSW Main Library", area: "Kensington", inDays: 6, hour: 11, host: "安安", people: ["豆豆"] },
  { id: "demo-e1", title: "Swap resumes over coffee", category: "TALK", isOnline: false, restaurant: "Fisher Library", area: "Camperdown", inDays: 1, hour: 15, host: "Grace", people: ["Dev", "Lily"], template: "job-resume" },
  { id: "demo-e2", title: "Mock interviews, take turns asking", category: "STUDY", isOnline: false, restaurant: "UTS Building 2", area: "Ultimo", inDays: 2, hour: 14, host: "Alex", people: ["Sam", "Priya"], template: "job-interview" },
  { id: "demo-e3", title: "What does a product manager do all day?", category: "TALK", isOnline: false, restaurant: "UNSW Business School", area: "Kensington", inDays: 3, hour: 18, host: "Hannah", people: ["Ollie", "Mei", "Chris"] },
  { id: "demo-e4", title: "Financial modelling study group", category: "STUDY", isOnline: false, restaurant: "Law Library", area: "Camperdown", inDays: 4, hour: 10, host: "Lucas", people: ["Ava", "Noah"] },
  { id: "demo-e5", title: "Coffee with a first-year consultant", category: "FOOD", isOnline: false, restaurant: "Barangaroo", area: "CBD", inDays: 2, hour: 12, host: "Jordan", people: ["Tara", "Ken"] },
  { id: "demo-e6", title: "Visit a startup hub together", category: "OUTING", isOnline: false, restaurant: "Wynyard", area: "CBD", inDays: 5, hour: 15, host: "Ethan", people: ["Zara", "Isla"] },
  { id: "demo-e7", title: "Startup demo night, go as a group", category: "SHOWS", isOnline: false, restaurant: "UTS Startups", area: "Ultimo", inDays: 6, hour: 18, host: "Wen", people: ["Theo", "Aisha", "Ben"] },
  { id: "demo-e8", title: "Walk and talk for career changers", category: "SPORTS", isOnline: false, restaurant: "Centennial Park", area: "Paddington", inDays: 3, hour: 8, host: "Nadia", people: ["Will"] },
  { id: "demo-e9", title: "Cashflow board game, then talk investing", category: "GAMES", isOnline: false, restaurant: "Near Town Hall", area: "CBD", inDays: 4, hour: 18, host: "Marcus", people: ["Joy", "Finn"] },
  { id: "demo-e10", title: "Finish one job application each", category: "STUDY", isOnline: true, restaurant: "Zoom", area: "线上", inDays: 2, hour: 20, host: "Sophie", people: ["Raj", "Emma"], template: "job-apply" },
  { id: "demo-e11", title: "Case practice in pairs, beginners welcome", category: "STUDY", isOnline: false, restaurant: "Fisher Library", area: "Camperdown", inDays: 3, hour: 14, host: "Mei", people: ["Omar", "Chris", "Ivy"] },
  { id: "demo-e12", title: "How I got my first job in data", category: "TALK", isOnline: false, restaurant: "Near Town Hall", area: "CBD", inDays: 5, hour: 18, host: "Raj", people: ["Lena", "Dev"] },
  { id: "demo-e13", title: "Write postgrad applications together", category: "STUDY", isOnline: false, restaurant: "UNSW Main Library", area: "Kensington", inDays: 6, hour: 11, host: "Isla", people: ["Noah"] },
];

export function demoCards(now = new Date()): (CardItem & { note: string; template?: TemplateKey })[] {
  return raw.map(({ inDays, hour, host, people, ...d }) => {
    const startsAt = new Date(now);
    startsAt.setDate(startsAt.getDate() + inDays);
    // 悉尼夏令时 UTC+11，服务器按 UTC 算
    startsAt.setUTCHours(hour - 11, 0, 0, 0);
    return { ...d, note: "", startsAt, host: { nickname: host, avatarUrl: null }, people: [host, ...people].map((n) => ({ nickname: n, avatarUrl: null })) };
  });
}

/** 示例跟随界面语言：英文界面只给英文示例，中文界面只给中文示例。 */
export const demoCardsFor = (lang: Lang, now = new Date()) => demoCards(now).filter((m) => postLang(m) === lang);
