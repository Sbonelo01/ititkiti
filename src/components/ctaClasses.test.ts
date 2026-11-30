import { describe, expect, it } from "vitest";
import { ctaClasses, type CtaSize, type CtaVariant } from "@/components/ctaClasses";

const VARIANTS: CtaVariant[] = ["primary", "secondary", "ghost", "danger", "on-dark"];
const SIZES: CtaSize[] = ["sm", "md", "lg"];

describe("ctaClasses", () => {
  it("keeps every button a pill of the right height, without scale or gradient", () => {
    for (const variant of VARIANTS) {
      for (const size of SIZES) {
        const classes = ctaClasses({ variant, size });
        expect(classes).toContain("rounded-full");
        expect(classes).not.toMatch(/scale-|gradient/);
        if (size === "sm") expect(classes).toContain("h-9");
        if (size === "md") expect(classes).toContain("h-11");
        if (size === "lg") expect(classes).toContain("h-12");
      }
    }
    expect(ctaClasses({ variant: "primary" })).toContain("bg-cta");
    expect(ctaClasses({ variant: "primary" })).toContain("hover:bg-cta-hover");
  });
});
