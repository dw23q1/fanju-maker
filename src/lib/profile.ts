import { MIN_TAGS } from "./constants";
import { parseList } from "./json";

type ProfileFields = {
  nickname: string | null;
  avatarUrl?: string | null;
  ageRange: string | null;
  bio: string | null;
  tags: string;
};

/** 自己上传的照片（不算 Google 等第三方带过来的头像）。 */
export const hasOwnPhoto = (avatarUrl?: string | null) => Boolean(avatarUrl?.startsWith("data:image/"));

/** 报名或发起前必填：本人真人头像、昵称、年龄段、一句话介绍、3 个兴趣标签。 */
export function isProfileComplete(u: ProfileFields): boolean {
  return Boolean(hasOwnPhoto(u.avatarUrl) && u.nickname?.trim() && u.ageRange && u.bio?.trim() && parseList(u.tags).length >= MIN_TAGS);
}

/** 只允许跳到本站路径；浏览器会把 "//" 和 "/\\" 开头的当成别的网站。 */
export const safePath = (next: string | null | undefined): string => (next && /^\/(?![/\\])/.test(next) ? next : "/meetups");

/** 登录后去哪：第一次使用（资料没填完）先去填资料，填完再回到原来要去的页面。 */
export function afterLogin(u: ProfileFields, next: string): string {
  const safe = safePath(next);
  return isProfileComplete(u) ? safe : `/profile?need=1&next=${encodeURIComponent(safe)}`;
}

/** 没有上传头像时，用昵称首字生成一个彩色头像。 */
export function avatarColor(seed: string): string {
  const palette = ["#e76f51", "#f4a261", "#2a9d8f", "#e9c46a", "#8ab17d", "#d62828", "#6d597a", "#457b9d"];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}
