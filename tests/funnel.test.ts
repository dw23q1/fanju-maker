import { describe, expect, it } from "vitest";
import { cohorts, funnel, sydneyWeek } from "../src/lib/funnel";

const d = (s: string) => new Date(s);
const user = (id: string, createdAt = "2027-01-05T02:00Z", profileDone = true) => ({ id, createdAt: d(createdAt), profileDone });
const mem = (userId: string, joinedAt = "2027-01-06T02:00Z", cancelledAt: string | null = null) => ({ userId, joinedAt: d(joinedAt), cancelledAt: cancelledAt ? d(cancelledAt) : null });
const meet = (id: string, startsAt: string | null, members: ReturnType<typeof mem>[], cancelled = false) => ({ id, startsAt: startsAt ? d(startsAt) : null, departedAt: null, cancelled, members });
const again = (raterId: string, rateeId: string) => ({ raterId, rateeId, value: "AGAIN" });
const now = d("2027-03-01T00:00Z");

describe("funnel", () => {
  const users = [user("a"), user("b"), user("c"), user("d"), user("e", undefined, false), user("f")];
  const meetups = [
    meet("m1", "2027-01-10T08:00Z", [mem("a"), mem("b"), mem("c"), mem("d", undefined, "2027-01-09T00:00Z")]),
    meet("m2", "2027-01-12T08:00Z", [mem("f")]), // 只有发起人，没凑成
  ];
  const counts = (s: ReturnType<typeof funnel>) => s.map((x) => x.count);

  it("逐步收窄；退出的、没凑成的不算吃过", () => {
    const s = funnel(users, meetups, [again("a", "b"), again("b", "a"), again("c", "a")], [], now);
    expect(counts(s)).toEqual([6, 5, 5, 3, 2]);
    expect(s.map((x) => x.fromPrev)).toEqual([null, 83, 100, 60, 67]);
  });
  it("被举报缺席的不算吃过", () => {
    expect(counts(funnel(users, meetups, [], [{ meetupId: "m1", reportedId: "c" }], now))[3]).toBe(2);
  });
  it("还没开始或已取消的饭局不算吃过", () => {
    expect(counts(funnel(users, [meet("x", "2027-04-01T08:00Z", [mem("a"), mem("b")]), meet("y", "2027-01-10T08:00Z", [mem("a"), mem("b")], true)], [], [], now))).toEqual([6, 5, 2, 0, 0]);
  });
  it("没有用户时不除以 0", () => expect(funnel([], [], [], [], now).map((x) => x.fromPrev)).toEqual([null, null, null, null, null]));
});

describe("cohorts", () => {
  it("按悉尼周一分组", () => {
    expect(sydneyWeek(d("2027-01-03T12:00Z"))).toBe("2026-12-28"); // 悉尼周日 23:00
    expect(sydneyWeek(d("2027-01-03T14:00Z"))).toBe("2027-01-04"); // 悉尼周一 01:00
  });
  it("算 7 天加入、30 天吃过、30 天内再吃", () => {
    const meetups = [
      meet("m1", "2027-01-10T08:00Z", [mem("a"), mem("b"), mem("c", "2027-01-20T00:00Z")]),
      meet("m2", "2027-01-25T08:00Z", [mem("a"), mem("z")]),
    ];
    expect(cohorts([user("a"), user("b"), user("c"), user("d")], meetups, [], now)).toEqual([{ week: "2027-01-04", size: 4, joined7: 50, ate30: 75, again30: 33 }]);
  });
  it("观察期没过完不给数字", () => {
    const [c] = cohorts([user("a", "2027-02-25T00:00Z")], [], [], now);
    expect(c).toMatchObject({ size: 1, joined7: null, ate30: null, again30: null });
  });
});
