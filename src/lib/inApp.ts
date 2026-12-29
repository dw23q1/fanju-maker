// Google 不允许在微信、小红书这类 App 自带的浏览器里登录（报 disallowed_useragent），
// 认出来以后提示用系统浏览器打开，不让人点了才看到报错。
const APPS: [RegExp, { zh: string; en: string }][] = [
  [/MicroMessenger/i, { zh: "微信", en: "WeChat" }],
  [/XiaoHongShu|xhsdiscover/i, { zh: "小红书", en: "Xiaohongshu" }],
  [/Instagram/i, { zh: "Instagram", en: "Instagram" }],
  [/FBAN|FBAV/i, { zh: "Facebook", en: "Facebook" }],
  [/LinkedInApp/i, { zh: "LinkedIn", en: "LinkedIn" }],
];

export const inAppBrowser = (ua: string | null | undefined) => APPS.find(([re]) => re.test(ua ?? ""))?.[1] ?? null;
