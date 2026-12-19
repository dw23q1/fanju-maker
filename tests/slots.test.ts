import { describe, expect, it } from "vitest";
import { nextOccurrence, parseSlots, slotOf, slotSummary, suggestTimes } from "../src/lib/slots";

// 2027-02-01 是周一；悉尼夏令时 UTC+11
const mondayNoonSydney = new Date("2027-02-01T01:00:00Z");

describe("slots", () => {
  it("parseSlots 只留合法时段", () => {
    expect(parseSlots('["0-2","9-9","4-2"]')).toEqual(["0-2", "4-2"]);
    expect(parseSlots("oops")).toEqual([]);
  });
  it("slotOf 按悉尼时间", () => {
    expect(slotOf(mondayNoonSydney)).toBe("0-1");
    expect(slotOf(new Date("2027-02-05T08:00:00Z"))).toBe("4-2"); // 周五 19:00
  });
  it("slotSummary", () => {
    expect(slotSummary(["0-2", "1-2", "2-2", "3-2", "4-2"])).toBe("周一至周五晚上");
    expect(slotSummary(["2-2", "5-2"])).toBe("周三、周六晚上");
    expect(slotSummary(["0-2", "1-2", "2-2", "3-2", "4-2", "5-1"])).toBe("周一至周五晚上、周六下午");
    expect(slotSummary(["0-0", "1-1", "2-2"])).toBe("每周 3 个时段");
  });
  it("nextOccurrence 至少 3 小时后", () => {
    expect(nextOccurrence("0-2", mondayNoonSydney)).toBe("2027-02-01T19:00");
    expect(nextOccurrence("0-1", mondayNoonSydney)).toBe("2027-02-08T14:00");
    expect(nextOccurrence("3-0", mondayNoonSydney)).toBe("2027-02-04T10:00");
  });
  it("suggestTimes 人数多的优先，同数取更近", () => {
    const s = suggestTimes(["0-2", "1-2", "3-2"], [["0-2", "1-2", "3-2"], ["3-2"], ["1-2", "3-2"]], mondayNoonSydney);
    expect(s.map((x) => [x.slot, x.count])).toEqual([["3-2", 3], ["1-2", 2]]);
  });
});
