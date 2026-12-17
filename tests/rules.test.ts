import { describe, expect, it } from "vitest";
import { avoidSet, commonGround, isLateCancel, meetupPhase, mutualAgain } from "../src/lib/rules";
import { parseLocal, toLocalInput, upcomingSlots } from "../src/lib/time";

const base = { cancelled: false, minSize: 4 };
const t0 = new Date("2027-01-08T08:00:00Z");

describe("meetupPhase", () => {
  it("没有时间 = 约时间中", () => expect(meetupPhase({ ...base, startsAt: null }, 5)).toBe("PLANNING"));
  it("不足 4 人 = 招募中", () => expect(meetupPhase({ ...base, startsAt: t0 }, 3, new Date("2027-01-01"))).toBe("OPEN"));
  it("4 人 = 已成局", () => expect(meetupPhase({ ...base, startsAt: t0 }, 4, new Date("2027-01-01"))).toBe("FORMED"));
  it("开饭 3 小时后 = 已结束", () =>
    expect(meetupPhase({ ...base, startsAt: t0 }, 4, new Date(t0.getTime() + 3 * 3600000))).toBe("ENDED"));
  it("到点没凑够 = 未成局", () => expect(meetupPhase({ ...base, startsAt: t0 }, 3, t0)).toBe("FAILED"));
  it("取消优先", () => expect(meetupPhase({ ...base, cancelled: true, startsAt: t0 }, 6)).toBe("CANCELLED"));
});

describe("isLateCancel", () => {
  it("提前 24 小时以上取消不计", () => expect(isLateCancel(t0, new Date(t0.getTime() - 25 * 3600000), true)).toBe(false));
  it("24 小时内取消且已成局才计", () => {
    expect(isLateCancel(t0, new Date(t0.getTime() - 2 * 3600000), true)).toBe(true);
    expect(isLateCancel(t0, new Date(t0.getTime() - 2 * 3600000), false)).toBe(false);
  });
});

describe("饭友与屏蔽", () => {
  const ratings = [
    { raterId: "me", rateeId: "a", value: "AGAIN" },
    { raterId: "a", rateeId: "me", value: "AGAIN" },
    { raterId: "me", rateeId: "b", value: "AGAIN" },
    { raterId: "b", rateeId: "me", value: "NEUTRAL" },
    { raterId: "c", rateeId: "me", value: "NEVER" },
  ];
  it("只有互选才是饭友", () => expect([...mutualAgain("me", ratings)]).toEqual(["a"]));
  it("对方单方面“不想再见”也会屏蔽", () => {
    expect([...avoidSet("me", ratings, [{ blockerId: "me", blockedId: "d" }])].sort()).toEqual(["c", "d"]);
  });
});

describe("共同点", () => {
  it("列出同校、标签和菜系", () => {
    const out = commonGround(
      { tags: ["桌游", "摄影"], cuisines: ["火锅"], school: "UNSW" },
      { tags: ["桌游"], cuisines: ["火锅", "日料"], school: "unsw" },
    );
    expect(out).toEqual(["同校 unsw", "桌游", "爱吃火锅"]);
  });
});

describe("悉尼时间", () => {
  it("夏令时（AEDT, UTC+11）", () => {
    expect(parseLocal("2027-01-08T19:00")!.toISOString()).toBe("2027-01-08T08:00:00.000Z");
  });
  it("冬令时（AEST, UTC+10）", () => {
    expect(parseLocal("2027-07-09T19:00")!.toISOString()).toBe("2027-07-09T09:00:00.000Z");
  });
  it("往返一致", () => expect(toLocalInput(parseLocal("2027-03-05T18:30")!)).toBe("2027-03-05T18:30"));
  it("固定时段都是周五或周六 19:00", () => {
    const slots = upcomingSlots(new Date("2027-01-04T00:00:00Z"));
    expect(slots.length).toBe(4);
    for (const s of slots) expect(toLocalInput(s).slice(11)).toBe("19:00");
  });
});
