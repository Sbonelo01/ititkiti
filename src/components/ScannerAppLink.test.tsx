// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ScannerAppLink from "@/components/ScannerAppLink";
import { SCANNER_APP_URL } from "@/constants/branding";

afterEach(() => {
  cleanup();
});

describe("ScannerAppLink", () => {
  it("renders a 44px pill that announces a new tab", () => {
    render(<ScannerAppLink />);
    const link = screen.getByRole("link", { name: /Open Tikiti Scanner/ });
    expect(link.className).toContain("rounded-full");
    expect(link.className).toContain("btn-scanner");
    expect(link.className).not.toContain("shadow-md");
    expect(link.getAttribute("href")).toBe(SCANNER_APP_URL);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(screen.getByText("(opens in a new tab)").className).toContain("sr-only");
    expect(link.querySelector("svg")).toBeTruthy();
  });

  it("hides the QR icon when the callout already shows one", () => {
    render(<ScannerAppLink showIcon={false} />);
    const link = screen.getByRole("link", { name: /Open Tikiti Scanner/ });
    expect(link.querySelectorAll("svg")).toHaveLength(1);
  });
});
