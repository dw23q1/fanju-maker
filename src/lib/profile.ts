import { parseList } from "./json";

type ProfileFields = {
  nickname: string | null;
  avatarUrl?: string | null;
  ageRange: string | null;
  bio: string | null;
  tags: string;
};

/** 报名前必填：昵称、年龄段、一句话介绍、3 个兴趣标签（头像可用默认头像）。 */
export function isProfileComplete(u: ProfileFields): boolean {
  return Boolean(u.nickname?.trim() && u.ageRange && u.bio?.trim() && parseList(u.tags).length >= 3);
}

/** 没有上传头像时，用昵称首字生成一个彩色头像。 */
export function avatarColor(seed: string): string {
  const palette = ["#e76f51", "#f4a261", "#2a9d8f", "#e9c46a", "#8ab17d", "#d62828", "#6d597a", "#457b9d"];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}
