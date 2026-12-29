import { describe, expect, it } from "vitest";
import { interval, pilot, verdict, type PilotMeetup, type PilotMember } from "../src/lib/pilot";

const now = new Date("2027-03-01T00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * 86400000);
const p = (userId: string, via: string | null = "FEED", joined = 40, extra: Partial<PilotMember> = {}): PilotMember => ({ userId, via, joinedAt: ago(joined), cancelledAt: null, removedAt: null, slots: null, ...extra });
/** start：几天前开始；null = 没定时间。第一个成员是发起人 */
const meet = (id: string, start: number | null, members: PilotMember[], extra: Partial<PilotMeetup> = {}): PilotMeetup => ({
  id, hostId: members[0].userId, mode: "USER", isPublic: true, createdAt: ago((start ?? 0) + 5), startsAt: start == null ? null : ago(start), departedAt: null, cancelled: false, flexSlots: null, members, ...extra,
});
const run = (meetups: PilotMeetup[], extra: Partial<Parameters<typeof pilot>[0]> = {}) => pilot({ meetups, ratings: [], noShows: [], wrote: [], ...extra }, now);
const host = (id = "h", joined = 45) => p(id, "HOST", joined);

describe("成桌", () => {
  it("3 人算一桌，靠陌生人凑满的另外数", () => {
    const t = run([
      meet("a", 5, [host(), p("x"), p("y")]),
      meet("b", 4, [host("h2"), p("x1", "LINK"), p("y1")]),
      meet("c", 3, [host("h3"), p("x2")]),
    ]).tables;
    expect(t).toEqual({ settled: 3, full: 2, strangers: 1, unknown: 0, waiting: 0 });
  });
  it("取消的、两周没定时间的算没成；还没到点的先不算", () => {
    const t = run([
      meet("a", 5, [host(), p("x"), p("y")], { cancelled: true }),
      meet("b", null, [host(), p("x"), p("y")], { createdAt: ago(15) }),
      meet("c", null, [host(), p("x"), p("y")], { createdAt: ago(3) }),
      meet("d", -2, [host(), p("x"), p("y")]),
    ]).tables;
    expect(t).toMatchObject({ settled: 2, full: 0, waiting: 2 });
  });
  it("以前一起参加过的不再是陌生人", () => {
    const t = run([meet("a", 20, [host(), p("x"), p("y")]), meet("b", 5, [host(), p("x"), p("y")])]).tables;
    expect(t).toMatchObject({ full: 2, strangers: 1 });
  });
  it("旧数据没记来源时单独数，管理员不算陌生人", () => {
    expect(run([meet("a", 5, [host(), p("x", null), p("y")])]).tables).toMatchObject({ full: 1, strangers: 0, unknown: 1 });
    expect(run([meet("a", 5, [host(), p("x"), p("y")])], { staff: new Set(["x"]) }).tables).toMatchObject({ full: 1, strangers: 0, unknown: 0 });
  });
  it("熟人局和系统凑局不算", () => {
    expect(run([meet("a", 5, [host(), p("x"), p("y")], { isPublic: false }), meet("b", 5, [host(), p("x"), p("y")], { mode: "SYSTEM" })]).tables.settled).toBe(0);
  });
});

describe("到场", () => {
  const m = meet("a", 5, [host(), p("rater"), p("wanted"), p("neutral"), p("never"), p("writer"), p("gone"), p("late", "FEED", 40, { cancelledAt: ago(4.99) }), p("early", "FEED", 40, { cancelledAt: ago(6) })]);
  it("没有动静的算不知道，不算到场", () => {
    const a = run([m], {
      ratings: [
        { meetupId: "a", raterId: "rater", rateeId: "wanted", value: "AGAIN" },
        { meetupId: "a", raterId: "rater", rateeId: "neutral", value: "NEUTRAL" },
        { meetupId: "a", raterId: "rater", rateeId: "never", value: "NEVER" },
      ],
      wrote: [{ meetupId: "a", userId: "writer" }],
      noShows: [{ meetupId: "a", reportedId: "gone" }, { meetupId: "a", reportedId: "gone" }],
    }).attendance;
    // 发车前退出的 early 不在名单里；发车后退出的 late 算没到
    expect(a).toEqual({ expected: 8, came: 3, absent: 2, unknown: 3, verdict: "FEW" });
  });
  it("人齐再定：时间不在勾过的时段里，发车后退出不算没到", () => {
    const flex = { flexSlots: '["0-0","4-2"]' };
    const late = (slots: string) => meet("a", 5, [host(), p("x"), p("late", "FEED", 40, { cancelledAt: ago(4.99), slots })], flex); // 悉尼周三上午开始
    expect(run([late('["4-2"]')]).attendance).toMatchObject({ expected: 2, absent: 0 });
    expect(run([late('["2-0"]')]).attendance).toMatchObject({ expected: 3, absent: 1 });
  });
  it("只有发起人的局、管理员不算", () => {
    expect(run([meet("a", 5, [host()])]).attendance.expected).toBe(0);
    expect(run([meet("a", 5, [host(), p("x")])], { staff: new Set(["h"]) }).attendance.expected).toBe(1);
  });
});

describe("两周内回来", () => {
  it("又加入或又参加都算；超过两周、自己退出、自己取消的不算", () => {
    const c = run([
      meet("a", 30, [host(), p("signed"), p("went"), p("slow"), p("quit"), p("selfcancel")]),
      meet("b", -3, [host("z", 25), p("signed", "FEED", 20), p("quit", "FEED", 20, { cancelledAt: ago(19) })]),
      meet("c", 20, [host("z2", 35), p("went", "FEED", 35)]),
      meet("d", 10, [host("z3", 12), p("slow", "FEED", 12)]),
      meet("e", 18, [host("selfcancel", 20)], { cancelled: true }),
    ]).comeback;
    // z3 和 slow 的第一次：slow 是 30 天前；z2、went…；z3 未满两周
    expect(c).toMatchObject({ eligible: 7, back: 2, again: 1, waiting: 1 });
  });
  it("缺席的人不算第一次参加", () => {
    expect(run([meet("a", 30, [host(), p("x")])], { noShows: [{ meetupId: "a", reportedId: "x" }] }).comeback.eligible).toBe(1);
  });
  it("按场景看时，第一次限定场景，回来不限", () => {
    const meetups = [meet("job", 30, [host(), p("x")]), meet("other", 25, [host("k", 28), p("x", "FEED", 28)])];
    expect(run(meetups, { inScope: (id) => id === "job" }).comeback).toMatchObject({ eligible: 2, back: 1 });
  });
});

describe("结论", () => {
  it("样本不够不下结论", () => expect(verdict(0, 0, 19, 15, 20)).toBe("FEW"));
  it("区间整个在停止线一侧才下结论", () => {
    expect(verdict(0, 0, 30, 15, 20)).toBe("STOP");
    expect(verdict(2, 0, 20, 15, 20)).toBe("UNSURE");
    expect(verdict(12, 0, 30, 15, 20)).toBe("GO");
  });
  it("不知道的人多时，两头都要过线", () => {
    expect(verdict(3, 25, 30, 40, 20)).toBe("UNSURE");
    expect(verdict(25, 3, 30, 40, 20)).toBe("GO");
  });
  it("Wilson 区间", () => {
    const [lo, hi] = interval(3, 20);
    expect([Math.round(lo), Math.round(hi)]).toEqual([5, 36]);
  });
});
