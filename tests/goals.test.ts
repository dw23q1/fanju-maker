import { describe, expect, it } from "vitest";
import { againReveal, cleanGoalTitle, cleanTakeaway, countByCategory, formatDay, GOAL_TITLE_MAX, splitPast, STAGES } from "../src/lib/goals";
import { PLANS, planSteps, suggestGoals, suggestSteps } from "../src/lib/plans";

const now = new Date("2026-12-24T08:00:00Z"); // 悉尼 12/24 19:00

describe("目标", () => {
  it("去掉自己写的“我想”和句号，不重复", () => {
    expect(cleanGoalTitle(" 我想把雅思考到 7 分。")).toBe("把雅思考到 7 分");
    expect(cleanGoalTitle("I want to get IELTS 7.")).toBe("get IELTS 7");
    expect(cleanGoalTitle("拿到暑期实习")).toBe("拿到暑期实习");
    expect(cleanGoalTitle("想")).toBe("");
  });
  it("日期只在离得远时带年份", () => {
    expect(formatDay(new Date("2027-03-15T12:59:00Z"), "zh", now)).toBe("3 月 15 日");
    expect(formatDay(new Date("2028-03-15T12:59:00Z"), "zh", now)).toBe("2028 年 3 月 15 日");
    expect(formatDay(new Date("2027-03-15T12:59:00Z"), "en", now)).toBe("15 Mar");
  });
});

describe("时间线", () => {
  const at = (h: number) => ({ at: new Date(now.getTime() + h * 3600000) });
  it("按时间排，太多时把更早的收起来，只多一条不收", () => {
    const hours = [-3, -9, -1, -7, -5, -2, -8];
    expect(splitPast(hours.map(at))).toEqual({ older: [], recent: [-9, -8, -7, -5, -3, -2, -1].map(at) });
    expect(splitPast([...hours, -20].map(at)).older).toEqual([-20, -9].map(at));
  });
});

describe("现成步骤", () => {
  it("每个状态都有几个目标可以点，长度不超过上限", () => {
    for (const s of STAGES) for (const lang of ["zh", "en"] as const) expect(suggestGoals(s.key, lang).length).toBeGreaterThanOrEqual(3);
    for (const p of PLANS) for (const x of [p.zh, p.en]) {
      expect(x.steps.length).toBeGreaterThanOrEqual(4);
      for (const line of [x.title, ...x.steps]) expect(line.length).toBeLessThanOrEqual(GOAL_TITLE_MAX);
    }
  });
  it("点了哪个目标就给哪一套；自己写的按关键词找，找不到给通用的", () => {
    for (const p of PLANS) for (const lang of ["zh", "en"] as const) expect(suggestSteps(p[lang].title, lang)).toEqual({ steps: p[lang].steps, known: true });
    expect(suggestSteps("拿到 Big4 暑期实习", "zh").steps).toContain("改好一版简历");
    expect(suggestSteps("学会冲浪", "zh").known).toBe(false);
  });
  it("现在这一步之前的算做完，空的去掉且不影响位置", () => {
    expect(planSteps(["a", " ", "b", "c"], 2)).toEqual([{ title: "a", done: true }, { title: "b", done: false }, { title: "c", done: false }]);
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
