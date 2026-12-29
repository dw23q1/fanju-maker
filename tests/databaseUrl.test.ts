import { describe, expect, it } from "vitest";
import { databaseUrl } from "../src/lib/databaseUrl";

describe("databaseUrl", () => {
  it("正式版和本地用 DATABASE_URL", () => {
    expect(databaseUrl({ VERCEL_ENV: "production", DATABASE_URL: "prod", PREVIEW_DATABASE_URL: "preview" })).toBe("prod");
    expect(databaseUrl({ DATABASE_URL: "local" })).toBe("local");
  });
  it("预览版只用 PREVIEW_DATABASE_URL", () => {
    expect(databaseUrl({ VERCEL_ENV: "preview", DATABASE_URL: "prod", PREVIEW_DATABASE_URL: "preview" })).toBe("preview");
  });
  it("预览版没配置时报错，不退回正式库", () => {
    expect(() => databaseUrl({ VERCEL_ENV: "preview", DATABASE_URL: "prod" })).toThrow();
  });
});
