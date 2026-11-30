import { describe, expect, it } from "vitest";
import { BRAND } from "@/constants/brand";

function channel(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const normalized = hex.replace("#", "");
  const red = channel(parseInt(normalized.slice(0, 2), 16));
  const green = channel(parseInt(normalized.slice(2, 4), 16));
  const blue = channel(parseInt(normalized.slice(4, 6), 16));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

describe("brand CTA colour", () => {
  it("keeps white on the CTA green at AA for normal text", () => {
    expect(BRAND.cta).toBe("#15803D");
    expect(BRAND.ctaHover).toBe("#166534");
    expect(contrast("#FFFFFF", BRAND.cta)).toBeGreaterThanOrEqual(4.5);
  });
});
