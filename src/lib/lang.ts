// 界面语言：只切换界面文字；帖子目前中英文广场共享（2026-12-21），分流开关见 visibleIn。
// 纯函数，方便单元测试。

export type Lang = "zh" | "en";
export const LANG_COOKIE = "fj_lang";

export const parseLang = (v: string | undefined | null): Lang => (v === "en" ? "en" : "zh");

/**
 * 打开网站时用哪种语言：手动选过的（cookie）优先，没选过就看浏览器的首选语言。
 * 中英文里排在前面的那个优先，两个都没有就用英文；完全没有语言信息时保持中文。
 */
export function pickLang(saved: string | undefined | null, acceptLanguage: string | undefined | null): Lang {
  if (saved === "zh" || saved === "en") return saved;
  const langs = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.split(";").map((s) => s.trim().toLowerCase());
      const q = params.find((p) => p.startsWith("q="));
      return { tag, q: q ? Number(q.slice(2)) : 1 };
    })
    .filter((l) => l.tag && l.tag !== "*" && l.q > 0)
    .sort((a, b) => b.q - a.q);
  // 浏览器列表里中英文谁在前就用谁；两个都没有（例如只有法语）用英文
  const first = langs.find((l) => /^(zh|en)(-|$)/.test(l.tag));
  if (first) return first.tag.startsWith("zh") ? "zh" : "en";
  return langs.length ? "en" : "zh";
}

const HAN = /\p{Script=Han}/u;

/** 文本里是否有汉字。 */
export const hasHan = (text: string) => HAN.test(text);

/** 帖子属于哪个广场：标题或说明里有汉字就是中文帖，否则是英文帖。 */
export function postLang(m: { title: string; note?: string | null }): Lang {
  return hasHan(`${m.title} ${m.note ?? ""}`) ? "zh" : "en";
}

/**
 * 帖子在哪个界面可见。2026-12-21 Daniel：中英文广场“目前先共享”，两种界面都显示全部帖子。
 * 想恢复分流时把 SPLIT_FEEDS 改成 true（中文界面只看中文帖，英文界面只看英文帖）。
 */
const SPLIT_FEEDS = false;
export const visibleIn = (lang: Lang, m: { title: string; note?: string | null }) => !SPLIT_FEEDS || postLang(m) === lang;

const DICT = {
  zh: {
    city: "悉尼",
    home: "首页",
    post: "发起",
    me: "我",
    login: "登录",
    search: "搜活动、地点或发起人",
    notifications: "通知",
    profile: "我的主页",
    mainNav: "主导航",
    categories: "分类",
    nearby: "附近",
    online: "线上",
    onlineAnywhere: "不限地点",
    joined: (n: number) => `已有 ${n} 人加入`,
    tbd: "时间投票中",
    rules: "社区规则",
    privacy: "隐私政策",
    feedback: "反馈建议",
    language: "语言",
    empty: "这里还没有活动。",
    demo: "示例",
    demoHead: "还可以约这些",
    demoNote: "以下是示例，人物和活动都是虚构的。",
    mine: "我发起的",
    boardHead: (scope: string, n: number) => [`${scope}现在`, `有 ${n} 个局`] as const,
    boardScopeAll: "悉尼",
    boardSub: "人还不多，正是认识第一批朋友的时候。",
    boardCta: "发起一个",
    joinedBadge: "已加入",
    emptyCta: "发起第一个",
    completeProfile: "先填资料才能报名：昵称、年龄段、一句话介绍、3 个兴趣标签。",
    completeProfileCta: "去填写",
    results: (q: string) => `“${q}”的搜索结果`,
    clearSearch: "清除搜索",
  },
  en: {
    city: "Sydney",
    home: "Home",
    post: "Post",
    me: "Me",
    login: "Log in",
    search: "Search activities, places or hosts",
    notifications: "Notifications",
    profile: "My profile",
    mainNav: "Main",
    categories: "Categories",
    nearby: "Nearby",
    online: "Online",
    onlineAnywhere: "Anywhere",
    joined: (n: number) => `${n} joined`,
    tbd: "Time being voted",
    rules: "Community rules",
    privacy: "Privacy",
    feedback: "Feedback",
    language: "Language",
    empty: "No activities here yet.",
    demo: "Example",
    demoHead: "Plans you could post",
    demoNote: "These are examples. The people and plans are made up.",
    mine: "Yours",
    boardHead: (scope: string, n: number) => [`${n} ${n === 1 ? "plan" : "plans"}`, ` in ${scope} now`] as const,
    boardScopeAll: "Sydney",
    boardSub: "Still early. A good time to meet the first few people.",
    boardCta: "Post one",
    joinedBadge: "Joined",
    emptyCta: "Post the first one",
    completeProfile: "Finish your profile to join: nickname, age range, a short intro and 3 interests.",
    completeProfileCta: "Finish profile",
    results: (q: string) => `Results for “${q}”`,
    clearSearch: "Clear search",
  },
} as const;

export const t = (lang: Lang) => DICT[lang];
