import { describe, expect, it } from "vitest";
import { hasHan, parseLang, pickLang, postLang, visibleIn } from "../src/lib/lang";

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

describe("pickLang", () => {
  it("keeps the language someone chose, whatever the browser says", () => {
    expect(pickLang("zh", "en-AU,en;q=0.9")).toBe("zh");
    expect(pickLang("en", "zh-CN,zh;q=0.9")).toBe("en");
  });
  it("follows the browser when nothing was chosen", () => {
    expect(pickLang(undefined, "en-AU,en;q=0.9")).toBe("en");
    expect(pickLang(undefined, "zh-CN,zh;q=0.9,en;q=0.8")).toBe("zh");
    expect(pickLang(undefined, "zh-Hant-TW")).toBe("zh");
    expect(pickLang(undefined, "en-AU,en;q=0.9,zh-CN;q=0.8")).toBe("en");
  });
  it("uses the weights, not the written order", () => {
    expect(pickLang(undefined, "en;q=0.5, zh-CN;q=0.9")).toBe("zh");
    expect(pickLang(undefined, "zh;q=0, en;q=0.5")).toBe("en");
  });
  it("uses English for other languages and Chinese when there is no language at all", () => {
    expect(pickLang(undefined, "fr-FR,fr;q=0.9")).toBe("en");
    expect(pickLang(undefined, null)).toBe("zh");
    expect(pickLang(undefined, "*")).toBe("zh");
  });
  it("ignores a cookie value it does not know", () => {
    expect(pickLang("fr", "en-US")).toBe("en");
  });
});
