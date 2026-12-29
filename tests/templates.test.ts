import { describe, expect, it } from "vitest";
import { CATEGORIES, MAX_SIZE_RANGE } from "../src/lib/constants";
import { demoCards } from "../src/lib/demo";
import { hasHan } from "../src/lib/lang";
import { NOTE_MAX, sceneOf, SCENES, TEMPLATES, templateOf, TITLE_MAX } from "../src/lib/templates";

// 新建页人数上限下拉框里有的选项
const SIZES = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20];

describe("开局模板", () => {
  it.each(TEMPLATES)("$key 填出来的内容不会被截断，选项都存在", (x) => {
    for (const text of [x.zh, x.en]) {
      expect(text.title.length).toBeLessThanOrEqual(TITLE_MAX);
      expect(text.note.length).toBeLessThanOrEqual(NOTE_MAX);
    }
    expect(hasHan(x.en.name + x.en.hint + x.en.title + x.en.note)).toBe(false);
    expect(CATEGORIES.some((c) => c.key === x.category)).toBe(true);
    expect(SIZES).toContain(x.maxSize);
    expect(x.maxSize).toBeLessThanOrEqual(MAX_SIZE_RANGE[1]);
    expect(SCENES).toHaveProperty(sceneOf(x.key)!);
  });
  it("key 不重复，认不出的 key 当没用模板", () => {
    expect(new Set(TEMPLATES.map((x) => x.key)).size).toBe(TEMPLATES.length);
    expect(templateOf("nope")).toBeUndefined();
    expect(sceneOf(null)).toBeNull();
  });
  it("示例帖子指向的模板都在", () => {
    const linked = demoCards().filter((d) => d.template);
    expect(linked).toHaveLength(5);
    for (const d of linked) expect(templateOf(d.template)).toBeDefined();
  });
});
