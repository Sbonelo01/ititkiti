import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === "node_modules") continue;
      walk(full, acc);
    } else if ((full.endsWith(".tsx") || full.endsWith(".ts")) && !full.endsWith(".test.ts") && !full.endsWith(".test.tsx")) {
      acc.push(full);
    }
  }
  return acc;
}

const SRC = path.resolve(process.cwd(), "src");

describe("UI guard rails", () => {
  it("does not put white text on green-600 buttons", () => {
    const offenders: string[] = [];
    for (const file of walk(SRC)) {
      if (file.endsWith("TikitiWordmark.tsx")) continue;
      const text = readFileSync(file, "utf8");
      if (!text.includes("text-white")) continue;
      if (/bg-green-(500|600)|#16A34A/i.test(text)) {
        offenders.push(path.relative(SRC, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("does not use scale, green gradients, or blue buttons", () => {
    const pattern = /hover:scale-105|bg-gradient-to-r from-green|bg-blue-500/;
    const offenders: string[] = [];
    for (const root of ["src/app", "src/components"]) {
      for (const file of walk(path.resolve(process.cwd(), root))) {
        if (pattern.test(readFileSync(file, "utf8"))) offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps event surfaces on the green palette", () => {
    const pattern = /(blue|purple|orange|indigo|pink)-(100|500|600)/;
    const files = [
      "src/components/EventDetailClient.tsx",
      "src/components/EventsPageClient.tsx",
      "src/app/dashboard/page.tsx",
    ];
    const offenders = files.filter((file) => pattern.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("does not hide focus without a visible replacement", () => {
    const offenders: string[] = [];
    for (const file of walk(SRC)) {
      const text = readFileSync(file, "utf8");
      if (text.includes("focus:outline-none") && !text.includes("focus-visible:")) {
        offenders.push(path.relative(SRC, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps share buttons on darker fills", () => {
    const share = readFileSync(path.resolve(process.cwd(), "src/components/EventShareBar.tsx"), "utf8");
    expect(share).toContain("bg-[#075E54]");
    expect(share).toContain("bg-[#166FE5]");
    expect(share).not.toContain("#25D366");
    expect(share).not.toContain("#1877F2");
  });

  it("does not let prose link colour cover buttons", () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain(".prose-tikiti a:not(.btn)");
    expect(css).not.toMatch(/\.prose-tikiti a\s*\{/);
  });

  it("uses the shared info layout and South African dates", () => {
    for (const file of ["src/app/contact/page.tsx", "src/app/terms/page.tsx", "src/app/privacy/page.tsx", "src/app/help/page.tsx", "src/app/faq/page.tsx"]) {
      const text = readFileSync(file, "utf8");
      expect(text).toContain("InfoPageLayout");
      expect(text).not.toContain("<main");
      expect(text).not.toContain("min-h-screen");
    }
    for (const file of walk(SRC).filter((item) => item.endsWith(".tsx"))) {
      expect(readFileSync(file, "utf8")).not.toContain("en-US");
    }
  });
});
