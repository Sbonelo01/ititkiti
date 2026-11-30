import { describe, expect, it } from "vitest";
import { formatSouthAfricanPhone, normalizeSouthAfricanPhone } from "@/lib/events/contactPhone";

describe("normalizeSouthAfricanPhone", () => {
  it("normalises local and +27 forms to E.164", () => {
    expect(normalizeSouthAfricanPhone("0821234567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("082 123 4567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("082-123-4567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("(082) 123 4567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("+27821234567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("+27 82 123 4567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("+27 (0)82 123 4567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("27821234567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("0027821234567")).toBe("+27821234567");
    expect(normalizeSouthAfricanPhone("  021 123 4567  ")).toBe("+27211234567");
  });

  it("rejects numbers that are not South African E.164", () => {
    expect(normalizeSouthAfricanPhone("")).toBeNull();
    expect(normalizeSouthAfricanPhone("082 123 456")).toBeNull();
    expect(normalizeSouthAfricanPhone("082123456789")).toBeNull();
    expect(normalizeSouthAfricanPhone("+1 202 555 0123")).toBeNull();
    expect(normalizeSouthAfricanPhone("+44 20 7946 0958")).toBeNull();
    expect(normalizeSouthAfricanPhone("call me")).toBeNull();
    expect(normalizeSouthAfricanPhone("+27821234567 ext 9")).toBeNull();
    expect(normalizeSouthAfricanPhone("++27821234567")).toBeNull();
  });

  it("formats a stored number for display", () => {
    expect(formatSouthAfricanPhone("+27821234567")).toBe("+27 82 123 4567");
    expect(formatSouthAfricanPhone("not a number")).toBe("not a number");
  });
});
