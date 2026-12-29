/**
 * 用哪个数据库。Vercel 预览版只用 PREVIEW_DATABASE_URL，没配置就直接报错，
 * 绝不退回 DATABASE_URL：预览构建会跑数据库迁移，退回去就会改到正式库。
 */
export function databaseUrl(env: Record<string, string | undefined> = process.env): string | undefined {
  if (env.VERCEL_ENV !== "preview") return env.DATABASE_URL;
  if (!env.PREVIEW_DATABASE_URL) throw new Error("PREVIEW_DATABASE_URL is not set. Preview deployments must not use the production database.");
  return env.PREVIEW_DATABASE_URL;
}
