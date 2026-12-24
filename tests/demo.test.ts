import { describe, expect, it } from "vitest";
import { demoCards, demoCardsFor } from "../src/lib/demo";
import { CATEGORIES } from "../src/lib/constants";
import { postLang } from "../src/lib/lang";

describe("示例活动", () => {
  it("跟随界面语言，不混中英文", () => {
    for (const lang of ["zh", "en"] as const) {
      const cards = demoCardsFor(lang);
      expect(cards.length).toBeGreaterThanOrEqual(6);
      expect(cards.every((m) => postLang(m) === lang)).toBe(true);
    }
  });
  it("id 都带 demo- 前缀且不重复：详情页靠它识别，不会去查数据库", () => {
    const ids = demoCards().map((m) => m.id);
    expect(ids.every((id) => id.startsWith("demo-"))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("除“其他”外每个分类两种语言都有示例，时间都在将来", () => {
    for (const lang of ["zh", "en"] as const)
      for (const c of CATEGORIES.filter((x) => x.key !== "OTHER")) expect(demoCardsFor(lang).some((m) => m.category === c.key), `${lang} ${c.key}`).toBe(true);
    expect(demoCards().every((m) => m.startsAt! > new Date())).toBe(true);
  });
});
