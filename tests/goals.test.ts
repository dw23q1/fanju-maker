import { describe, expect, it } from "vitest";
import { againReveal, cleanTakeaway, countByCategory, daysLeft, formatDay, parseDeadline, trailPositions } from "../src/lib/goals";

const now = new Date("2026-12-24T08:00:00Z"); // 悉尼 12/24 19:00

describe("目标", () => {
  it("截止日期算到悉尼当天结束，今天也可以", () => {
    expect(parseDeadline("2027-03-15", now)?.toISOString()).toBe("2027-03-15T12:59:00.000Z");
    expect(parseDeadline("2026-12-24", now)).not.toBeNull();
  });
  it("过期、超过两年、不存在的日期和乱填都不收", () => {
    for (const v of ["2026-12-23", "2029-12-24", "2027-02-30", "", "明年"]) expect(parseDeadline(v, now)).toBeNull();
  });
  it("按悉尼日历日数天数", () => {
    expect(daysLeft(parseDeadline("2027-03-15", now)!, now)).toBe(81);
    expect(daysLeft(parseDeadline("2026-12-24", now)!, now)).toBe(0);
    expect(daysLeft(new Date("2026-12-23T12:59:00Z"), now)).toBe(-1);
  });
  it("日期只在离得远时带年份", () => {
    expect(formatDay(new Date("2027-03-15T12:59:00Z"), "zh", now)).toBe("3 月 15 日");
    expect(formatDay(new Date("2028-03-15T12:59:00Z"), "zh", now)).toBe("2028 年 3 月 15 日");
    expect(formatDay(new Date("2027-03-15T12:59:00Z"), "en", now)).toBe("15 Mar");
  });
});

describe("路上的点", () => {
  const s = new Date(0), e = new Date(1000);
  it("按时间比例放，超出两头的收回来", () => {
    expect(trailPositions(s, e, [new Date(-5), new Date(500), new Date(2000)])).toEqual([0, 50, 100]);
  });
  it("挨太近的错开，且不超出末尾", () => {
    expect(trailPositions(s, e, [new Date(500), new Date(500)], 4)).toEqual([50, 54]);
    expect(trailPositions(s, e, [new Date(990), new Date(1000)], 4)).toEqual([96, 100]);
  });
  it("点再多也放得下", () => {
    const p = trailPositions(s, e, Array.from({ length: 50 }, () => new Date(500)));
    expect(p.every((x, i) => x >= 0 && x <= 100 && (i === 0 || x > p[i - 1]))).toBe(true);
  });
});

describe("收获和数字", () => {
  it("最多三行，去掉空行", () => {
    expect(cleanTakeaway(" a \n\n b\r\nc\nd")).toBe("a\nb\nc");
    expect(cleanTakeaway(" \n ")).toBeNull();
  });
  it("分类从多到少", () => expect(countByCategory(["FOOD", "STUDY", "STUDY"])).toEqual([["STUDY", 2], ["FOOD", 1]]));
  it("想再见人数：不到 3 个人选过不显示，够了只数人不数次", () => {
    const r = (raterId: string, value: string) => ({ raterId, rateeId: "me", value });
    expect(againReveal("me", [r("a", "AGAIN"), r("b", "AGAIN"), r("a", "AGAIN")])).toBeNull();
    expect(againReveal("me", [r("a", "AGAIN"), r("a", "AGAIN"), r("b", "AGAIN"), r("c", "NEVER")])).toBe(2);
  });
});
