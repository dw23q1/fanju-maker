import { describe, expect, it } from "vitest";
import { inAppBrowser } from "../src/lib/inApp";

describe("inAppBrowser", () => {
  it("认出微信", () => expect(inAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.50 NetType/WIFI")?.zh).toBe("微信"));
  it("普通 Safari、Chrome 和没有信息时不提示", () => {
    expect(inAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")).toBeNull();
    expect(inAppBrowser(null)).toBeNull();
  });
});
