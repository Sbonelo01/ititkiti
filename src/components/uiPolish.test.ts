import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { POWERED_BY_LINE } from "@/constants/landing";

function source(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("UI polish guards", () => {
  it("removes the white gap under main and keeps the footer legal line", () => {
    const layout = source("src/app/layout.tsx");
    const footer = source("src/components/Footer.tsx");
    expect(layout).toContain("min-h-dvh");
    expect(layout).not.toContain("min-h-screen");
    expect(layout).not.toContain("pb-[var(--mobile-nav-offset)]");
    expect(layout).toMatch(/<html[\s\S]*plusJakarta\.variable/);
    expect(footer).toContain("pb-[var(--mobile-nav-offset)]");
    expect(footer).toContain("POWERED_BY_LINE");
    expect(POWERED_BY_LINE).toBe("Powered by IZIBONELO TECH PTY LTD");
  });

  it("sets primary to green-700 and keeps upcoming events as a code filter", () => {
    const css = source("src/app/globals.css");
    expect(css).toContain("--color-primary: #15803d");
    const events = source("src/components/EventsPageClient.tsx");
    expect(events).toContain('searchParams.get("when") === "past"');
    expect(events).toContain("formatEventWhen");
    expect(events).toContain("Ended");
    expect(events).not.toContain("toLocaleDateString('en-US'");
  });
});
