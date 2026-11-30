import { beforeAll, describe, expect, it } from "vitest";

describe("formatEventWhen under a non-SA timezone", () => {
  beforeAll(() => {
    process.env.TZ = "America/New_York";
  });

  it("still prints 17:00 Johannesburg time", async () => {
    const { formatEventWhen } = await import("@/utils/upcomingEvents");
    const label = formatEventWhen("2026-11-20T15:00:00Z");
    expect(label).toContain("17:00");
    expect(label).toContain("20 November 2026");
  });
});
