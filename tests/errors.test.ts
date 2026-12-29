import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ERRORS_EN, errorText } from "../src/lib/errors";

const FILES = ["src/app/actions.ts", "src/app/feedback/actions.ts", "src/app/account/actions.ts"];

describe("报错的英文", () => {
  it("每条直接写死的中文报错都有英文", () => {
    const missing: string[] = [];
    for (const f of FILES) {
      const src = readFileSync(f, "utf8");
      for (const line of src.split("\n")) {
        // 已经按语言二选一的（en ? "…" : "…"）不用查
        if (!/fail\(|return .*"/.test(line) || /\ben \?/.test(line)) continue;
        for (const [, s] of line.matchAll(/"([^"]*\p{Script=Han}[^"]*)"/gu)) if (!ERRORS_EN[s]) missing.push(s);
      }
    }
    expect(missing).toEqual([]);
  });
  it("中文界面保持原文，没收录的原样显示", () => {
    expect(errorText("人满了", "zh")).toBe("人满了");
    expect(errorText("人满了", "en")).toBe("This plan is full");
    expect(errorText("别的", "en")).toBe("别的");
  });
});
