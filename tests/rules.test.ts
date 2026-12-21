import { describe, expect, it } from "vitest";
import { avoidSet, commonGround, departureTime, isLateCancel, meetupPhase, mutualAgain } from "../src/lib/rules";
import { parseLocal, toLocalInput, upcomingSlots } from "../src/lib/time";

const base = { cancelled: false };
const t0 = new Date("2027-02-01T08:00:00Z");
const h = (n: number) => new Date(t0.getTime() + n * 3600000);

describe("meetupPhase（发车）", () => {
  it("没有时间 = 约时间中", () => expect(meetupPhase({ ...base, startsAt: null }, 5)).toBe("PLANNING"));
  it("发车前 = 招募中，人数多少都一样", () => {
    expect(meetupPhase({ ...base, startsAt: t0 }, 1, h(-3))).toBe("OPEN");
    expect(meetupPhase({ ...base, startsAt: t0 }, 8, h(-3))).toBe("OPEN");
  });
  it("开始前 2 小时自动发车", () => expect(meetupPhase({ ...base, startsAt: t0 }, 2, h(-2))).toBe("FORMED"));
  it("发起人手动发车后立即是已发车", () => expect(meetupPhase({ ...base, startsAt: t0, departedAt: h(-30) }, 3, h(-29))).toBe("FORMED"));
  it("到发车时间只有发起人 = 没凑成", () => expect(meetupPhase({ ...base, startsAt: t0 }, 1, h(-1))).toBe("FAILED"));
  it("开始 3 小时后 = 已结束", () => expect(meetupPhase({ ...base, startsAt: t0 }, 2, h(3))).toBe("ENDED"));
  it("取消优先", () => expect(meetupPhase({ ...base, cancelled: true, startsAt: t0 }, 6)).toBe("CANCELLED"));
});

describe("departureTime", () => {
  it("手动发车优先", () => expect(departureTime({ startsAt: t0, departedAt: h(-10) })).toEqual(h(-10)));
  it("否则开始前 2 小时", () => expect(departureTime({ startsAt: t0 })).toEqual(h(-2)));
});

describe("isLateCancel", () => {
  it("发车前退出不计", () => expect(isLateCancel(h(-2), h(-3), true)).toBe(false));
  it("发车后退出才计", () => {
    expect(isLateCancel(h(-2), h(-1), true)).toBe(true);
    expect(isLateCancel(h(-2), h(-1), false)).toBe(false);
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
