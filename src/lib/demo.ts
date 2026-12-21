import type { CardItem } from "@/components/ActivityCard";

// 广场还没有真实帖子时显示的示例，页面上会标“示例”，点进去是示例详情页（DemoDetail）
type Demo = Omit<CardItem, "startsAt" | "host" | "people"> & { inDays: number; hour: number; host: string; people: string[] };

const raw: Demo[] = [
  { id: "demo-1", title: "一起吃火锅，牛油锅", category: "FOOD", isOnline: false, restaurant: "小龙坎", area: "CBD", inDays: 1, hour: 19, host: "小林", people: ["阿杰", "Mia", "糖糖"] },
  { id: "demo-2", title: "周末图书馆自习，互相监督", category: "STUDY", isOnline: false, restaurant: "Fisher Library", area: "USYD", inDays: 2, hour: 10, host: "Kiki", people: ["周周"] },
  { id: "demo-3", title: "Bondi 到 Coogee 海岸步道", category: "OUTING", isOnline: false, restaurant: "Bondi Beach", area: "东区", inDays: 3, hour: 8, host: "大卫", people: ["小鱼", "Leo", "安安", "七七", "Zoe"] },
  { id: "demo-4", title: "狼人杀新手局，有人带", category: "GAMES", isOnline: false, restaurant: "Mind Games", area: "Chinatown", inDays: 2, hour: 18, host: "阿May", people: ["橙子", "Tom"] },
  { id: "demo-5", title: "线上读书会：《置身事内》第三章", category: "TALK", isOnline: true, restaurant: "腾讯会议", area: "线上", inDays: 4, hour: 20, host: "书呆子", people: ["一一", "Ray", "小满"] },
  { id: "demo-6", title: "羽毛球双打缺两人", category: "SPORTS", isOnline: false, restaurant: "UNSW Sports Centre", area: "Kensington", inDays: 1, hour: 17, host: "阿豪", people: ["Ivy"] },
  { id: "demo-7", title: "去 MCA 看新展，看完喝咖啡", category: "SHOWS", isOnline: false, restaurant: "MCA", area: "The Rocks", inDays: 5, hour: 14, host: "Luna", people: ["小北", "可可"] },
  { id: "demo-8", title: "Haymarket 吃烤鱼", category: "FOOD", isOnline: false, restaurant: "探鱼", area: "Haymarket", inDays: 3, hour: 18, host: "饭桶", people: ["阿肯", "西西", "Ben", "朵朵"] },
  { id: "demo-9", title: "期末前一起刷 COMP1511", category: "STUDY", isOnline: true, restaurant: "Discord", area: "线上", inDays: 2, hour: 21, host: "码农小王", people: ["Jay"] },
  { id: "demo-10", title: "周日 Paddy's Market 买菜，回来一起包饺子", category: "FOOD", isOnline: false, restaurant: "Paddy's Market", area: "Haymarket", inDays: 6, hour: 11, host: "饺子", people: ["花卷", "馒头"] },
  { id: "demo-11", title: "蓝山一日游，拼车", category: "OUTING", isOnline: false, restaurant: "Katoomba", area: "蓝山", inDays: 7, hour: 7, host: "老张", people: ["阿瑶", "Sam", "Nina"] },
  { id: "demo-12", title: "简历互改 + 面试经验分享", category: "TALK", isOnline: false, restaurant: "UTS Building 2", area: "Ultimo", inDays: 4, hour: 15, host: "Grace", people: ["小A", "Eric", "米粒", "豆豆", "Vic"] },
  { id: "demo-e1", title: "Weekly badminton, looking for regulars", category: "SPORTS", isOnline: false, restaurant: "Roundhouse Courts", area: "Kensington", inDays: 2, hour: 18, host: "Alex", people: ["Priya", "Sam"] },
  { id: "demo-e2", title: "Board game night, beginners welcome", category: "GAMES", isOnline: false, restaurant: "The Games Shop", area: "CBD", inDays: 3, hour: 19, host: "Jordan", people: ["Mei", "Chris", "Tara"] },
  { id: "demo-e3", title: "Dumplings in Chinatown", category: "FOOD", isOnline: false, restaurant: "Mamak", area: "Haymarket", inDays: 1, hour: 18, host: "Hannah", people: ["Ollie"] },
  { id: "demo-e4", title: "Sunday coastal walk, Bondi to Bronte", category: "OUTING", isOnline: false, restaurant: "Bondi Icebergs", area: "Bondi", inDays: 4, hour: 8, host: "Lucas", people: ["Ava", "Noah", "Isla", "Ken", "Ruby"] },
  { id: "demo-e5", title: "Online study sprint before finals", category: "STUDY", isOnline: true, restaurant: "Zoom", area: "线上", inDays: 2, hour: 20, host: "Sophie", people: ["Raj", "Emma"] },
  { id: "demo-e6", title: "Art Gallery NSW, then coffee", category: "SHOWS", isOnline: false, restaurant: "Art Gallery of NSW", area: "The Domain", inDays: 5, hour: 13, host: "Ethan", people: ["Zara"] },
];

export function demoCards(now = new Date()): (CardItem & { note: string })[] {
  return raw.map(({ inDays, hour, host, people, ...d }) => {
    const startsAt = new Date(now);
    startsAt.setDate(startsAt.getDate() + inDays);
    // 悉尼夏令时 UTC+11，服务器按 UTC 算
    startsAt.setUTCHours(hour - 11, 0, 0, 0);
    return { ...d, note: "", startsAt, host: { nickname: host, avatarUrl: null }, people: [host, ...people].map((n) => ({ nickname: n, avatarUrl: null })) };
  });
}
