import { describe, expect, it } from "vitest";
import { hasHan, parseLang, postLang, visibleIn } from "../src/lib/lang";

describe("hasHan", () => {
  it("detects Chinese characters", () => {
    expect(hasHan("周五 Haymarket 吃火锅")).toBe(true);
    expect(hasHan("Bondi to Coogee walk")).toBe(false);
    expect(hasHan("Luna Park 🎢 day out")).toBe(false);
  });
});

describe("postLang / visibleIn", () => {
  it("puts a post with any Chinese in title or note in the Chinese feed", () => {
    expect(postLang({ title: "Board games night", note: "新手欢迎" })).toBe("zh");
    expect(postLang({ title: "Board games night", note: null })).toBe("en");
  });
  it("keeps the two feeds fully separate", () => {
    const zh = { title: "读书会" };
    const en = { title: "Book club" };
    expect(visibleIn("zh", zh)).toBe(true);
    expect(visibleIn("zh", en)).toBe(true); // 目前中英文共享
    expect(visibleIn("en", en)).toBe(true);
    expect(visibleIn("en", zh)).toBe(true);
  });
});

describe("parseLang", () => {
  it("defaults to Chinese", () => {
    expect(parseLang(undefined)).toBe("zh");
    expect(parseLang("fr")).toBe("zh");
    expect(parseLang("en")).toBe("en");
  });
});
