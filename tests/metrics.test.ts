import { describe, expect, it } from "vitest";
import { computeMetrics, mutualPairs } from "../src/lib/metrics";

const d = (s: string) => new Date(s);
const r = (raterId: string, rateeId: string, value = "AGAIN", at = "2027-01-10", meetupId = "m1") => ({
  meetupId, raterId, rateeId, value, createdAt: d(at),
});

describe("mutualPairs", () => {
  it("只算双方都选想再见，且一对只算一次", () => {
    expect(mutualPairs([r("a", "b"), r("b", "a"), r("a", "c"), r("c", "a", "NEUTRAL"), r("a", "b", "AGAIN", "2027-02-01", "m2")])).toBe(1);
  });
  it("按较晚一方的时间算本周", () => {
    expect(mutualPairs([r("a", "b", "AGAIN", "2027-01-01"), r("b", "a", "AGAIN", "2027-01-20")], d("2027-01-15"))).toBe(1);
    expect(mutualPairs([r("a", "b", "AGAIN", "2027-01-01"), r("b", "a", "AGAIN", "2027-01-05")], d("2027-01-15"))).toBe(0);
  });
});

describe("computeMetrics", () => {
  const mem = (...ids: string[]) => ids.map((userId) => ({ userId, cancelledAt: null }));
  const meetups = [
    { id: "m1", startsAt: d("2027-01-01T08:00Z"), cancelled: false, minSize: 4, members: mem("a", "b", "c", "d") },
    { id: "m2", startsAt: d("2027-01-20T08:00Z"), cancelled: false, minSize: 4, members: mem("a", "b", "c", "e") },
    { id: "m3", startsAt: d("2027-01-21T08:00Z"), cancelled: false, minSize: 4, members: mem("x", "y") },
  ];
  const m = computeMetrics(meetups, [r("a", "b"), r("b", "a")], [{ meetupId: "m1", reportedId: "d" }], d("2027-03-01"));
  it("成局率 = 成局 / 到点的饭局", () => expect(m.formRate).toBe(67));
  it("到场率扣掉被举报缺席的人", () => expect(m.attendanceRate).toBe(88));
  it("评价完成率", () => expect(m.ratingRate).toBe(25));
  it("30 天复约率", () => {
    expect(m.repeatEligible).toBe(5);
    expect(m.repeat30Rate).toBe(60);
  });
});
