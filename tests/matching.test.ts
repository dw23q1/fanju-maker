import { describe, expect, it } from "vitest";
import { planMatches, type Candidate } from "../src/lib/matching";

let n = 0;
function c(userId: string, area = "CBD", cuisines = ["火锅"], budget: [number, number] = [20, 40]): Candidate {
  return {
    requestId: `r-${userId}`,
    userId,
    area,
    cuisines,
    budgetMin: budget[0],
    budgetMax: budget[1],
    ageRange: "22-25",
    createdAt: new Date(2026, 0, 1, 0, n++),
  };
}
const never = () => false;

describe("planMatches", () => {
  it("3 个人凑不成局", () => {
    const plan = planMatches([c("a"), c("b"), c("c")], [], { hardFilter: false, avoid: never });
    expect(plan.newGroups).toHaveLength(0);
  });

  it("4 到 6 人成一桌，第 7 人等下一桌", () => {
    const people = ["a", "b", "c", "d", "e", "f", "g"].map((id) => c(id));
    const plan = planMatches(people, [], { hardFilter: false, avoid: never });
    expect(plan.newGroups).toHaveLength(1);
    expect(plan.newGroups[0]).toHaveLength(6);
  });

  it("8 个人成一桌 6 人，剩 2 人不足 4 人", () => {
    const people = Array.from({ length: 8 }, (_, i) => c(`u${i}`));
    const plan = planMatches(people, [], { hardFilter: false, avoid: never });
    expect(plan.newGroups.map((g) => g.length)).toEqual([6]);
  });

  it("互相“不想再见”的人不会同桌", () => {
    const people = ["a", "b", "c", "d", "e"].map((id) => c(id));
    const avoid = (x: string, y: string) => (x === "a" && y === "b") || (x === "b" && y === "a");
    const plan = planMatches(people, [], { hardFilter: false, avoid });
    for (const g of plan.newGroups) {
      const ids = g.map((m) => m.userId);
      expect(ids.includes("a") && ids.includes("b")).toBe(false);
    }
    expect(plan.newGroups).toHaveLength(1);
  });

  it("冷启动期不同区域也能凑到一起；硬过滤打开后不行", () => {
    const people = [c("a", "CBD"), c("b", "CBD"), c("c", "Burwood"), c("d", "Burwood")];
    expect(planMatches(people, [], { hardFilter: false, avoid: never }).newGroups).toHaveLength(1);
    expect(planMatches(people, [], { hardFilter: true, avoid: never }).newGroups).toHaveLength(0);
  });

  it("硬过滤时预算没交集不同桌", () => {
    const people = [c("a"), c("b"), c("c"), c("d", "CBD", ["火锅"], [80, 120])];
    expect(planMatches(people, [], { hardFilter: true, avoid: never }).newGroups).toHaveLength(0);
  });

  it("偏好更接近的人优先同桌", () => {
    const people = [
      c("seed", "CBD", ["川菜", "火锅"]),
      c("far1", "Parramatta", ["西餐"], [80, 100]),
      c("near1", "CBD", ["川菜", "火锅"]),
      c("near2", "CBD", ["川菜"]),
      c("near3", "CBD", ["火锅"]),
    ];
    const plan = planMatches(people, [], { hardFilter: false, avoid: never, max: 4 });
    expect(plan.newGroups[0].map((m) => m.userId).sort()).toEqual(["near1", "near2", "near3", "seed"]);
  });

  it("先补进同时段还有空位的系统饭局", () => {
    const plan = planMatches(
      [c("x")],
      [{ meetupId: "m1", area: "CBD", memberIds: ["a", "b", "c", "d"], cuisine: "火锅" }],
      { hardFilter: false, avoid: never },
    );
    expect(plan.fills).toEqual([{ meetupId: "m1", requestId: "r-x", userId: "x" }]);
  });

  it("不补进有“不想再见”对象的饭局", () => {
    const plan = planMatches(
      [c("x")],
      [{ meetupId: "m1", area: "CBD", memberIds: ["a", "b", "c", "d"], cuisine: null }],
      { hardFilter: false, avoid: (p, q) => [p, q].includes("x") && [p, q].includes("a") },
    );
    expect(plan.fills).toHaveLength(0);
  });
});
