import { describe, expect, it } from "vitest";
import { areaFromAddress } from "../src/lib/places";

describe("areaFromAddress", () => {
  it("取 NSW 前面的 suburb", () => {
    expect(areaFromAddress("Fisher Library, Eastern Ave, Camperdown NSW 2006")).toBe("Camperdown");
    expect(areaFromAddress("401 Sussex St, Haymarket NSW 2000, Australia")).toBe("Haymarket");
    expect(areaFromAddress("1 Main St, north sydney nsw 2060")).toBe("North Sydney");
  });
  it("猜不到时是悉尼", () => {
    expect(areaFromAddress("fisher libry")).toBe("悉尼");
  });
});
