// 首发：悉尼中国大学生（PRD v0.3）
export const TIME_ZONE = "Australia/Sydney";

export const CUISINES = [
  "川菜", "湘菜", "粤菜", "火锅", "烧烤", "东北菜", "江浙菜", "西北菜",
  "日料", "韩餐", "泰餐", "越南菜", "西餐", "早午餐", "甜品", "素食",
] as const;

// 饭局集中在市中心和大学周边，保证密度
export const AREAS = [
  "CBD", "Haymarket / Chinatown", "Ultimo / UTS", "Camperdown / USYD",
  "Kensington / UNSW", "Macquarie Park / MQ", "Chatswood", "Burwood",
  "Hurstville", "Parramatta",
] as const;

export const THEMES = [
  "同专业", "同校", "语言交换", "菜系探店", "新生局", "考试周解压", "周末早午餐",
] as const;

export const AGE_RANGES = ["18-21", "22-25", "26-30", "30+"] as const;

// 兴趣标签至少 3 个、最多 6 个
export const MIN_TAGS = 3;
export const MAX_TAGS = 6;
export const TAG_SUGGESTIONS = [
  "健身", "摄影", "桌游", "剧本杀", "电影", "音乐", "徒步", "看展", "游戏",
  "读书", "咖啡", "旅行", "编程", "投资", "动漫", "篮球", "羽毛球", "猫",
];
export const TAG_SUGGESTIONS_EN = [
  "Fitness", "Photography", "BoardGames", "Film", "Music", "Hiking", "Art", "Gaming",
  "Reading", "Coffee", "Travel", "Coding", "Investing", "Anime", "Basketball", "Badminton", "Cats",
];

export const GROUP_MIN = 4;
export const GROUP_MAX = 6;
// 饭局开始后多久视为结束，进入“想不想再见”环节
export const MEAL_DURATION_HOURS = 3;
// 发车：发起人随时可以发车；没手动发车的，开始前这么多小时自动发车（Daniel 2026-12-18）
export const AUTO_DEPART_HOURS = 2;
// 发车至少要有几个人（发起人 + 1）
export const MIN_TO_DEPART = 2;
// 人数上限可不填；填的话在这个范围内
export const MAX_SIZE_RANGE = [2, 30] as const;
// 缺席记录达到几次后限制报名陌生人饭局（F9）
export const ABSENCE_LIMIT = 2;

export const RATING_LABEL = {
  AGAIN: "想再见",
  NEUTRAL: "无所谓",
  NEVER: "不想再见",
} as const;
export type RatingValue = keyof typeof RATING_LABEL;
export const RATING_LABEL_EN: Record<RatingValue, string> = { AGAIN: "Again", NEUTRAL: "Either way", NEVER: "Not again" };

// 活动分类：不只是吃饭，任何合法的组局都可以（2026-12 设计改版）
export const CATEGORIES = [
  { key: "FOOD", zh: "吃饭", en: "Food", tint: "#FAE5E0" },
  { key: "STUDY", zh: "学习", en: "Study", tint: "#E2EBF6" },
  { key: "SPORTS", zh: "运动", en: "Sports", tint: "#E2EFE8" },
  { key: "OUTING", zh: "出去玩", en: "Outings", tint: "#FBF1CC" },
  { key: "SHOWS", zh: "看展演出", en: "Shows", tint: "#E2EBF6" },
  { key: "GAMES", zh: "桌游", en: "Board games", tint: "#FBF1CC" },
  { key: "TALK", zh: "分享会", en: "Talks", tint: "#E2EFE8" },
  { key: "OTHER", zh: "其他", en: "Other", tint: "#FAE5E0" },
] as const;
export type CategoryKey = (typeof CATEGORIES)[number]["key"];
export const categoryOf = (key: string) => CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1];

// 线上活动的区域和地址统一写成这个值
export const ONLINE_AREA = "线上";
