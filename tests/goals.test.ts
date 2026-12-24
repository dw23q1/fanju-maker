import { describe, expect, it } from "vitest";
import { againReveal, cleanTakeaway, countByCategory, daysLeft, formatDay, parseDeadline, pickTimeline } from "../src/lib/goals";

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

describe("时间线", () => {
  const at = (h: number, kind = "counted") => ({ at: new Date(now.getTime() + h * 3600000), kind });
  it("只写最近 3 个和接下来 2 个，其余给数量", () => {
    const r = pickTimeline([at(3), at(-1), at(-5), at(1), at(-3), at(-9), at(2)], now);
    expect(r.past).toEqual([at(-5), at(-3), at(-1)]);
    expect(r.next).toEqual([at(1), at(2)]);
    expect([r.hidden, r.later]).toEqual([1, 1]);
  });
  it("和目标有关的优先，别的局只补空位，顺序仍按时间", () => {
    const r = pickTimeline([at(-9), at(-7, "step"), at(-5, "past"), at(-1, "past")], now);
    expect(r.past).toEqual([at(-9), at(-7, "step"), at(-1, "past")]);
    expect(r.hidden).toBe(1);
  });
  it("一个局都没有也不出错", () => expect(pickTimeline([], now)).toEqual({ hidden: 0, past: [], next: [], later: 0 }));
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
