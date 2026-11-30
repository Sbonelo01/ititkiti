import { describe, expect, it } from "vitest";
import { MOBILE_SELL_LABEL } from "@/constants/navCopy";

describe("nav copy", () => {
  it("keeps the mobile sell label on one short line", () => {
    expect(MOBILE_SELL_LABEL.length).toBeLessThanOrEqual(12);
    expect(MOBILE_SELL_LABEL).toBe("Sell tickets");
  });
});
