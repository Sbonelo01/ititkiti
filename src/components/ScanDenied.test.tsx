// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ScanDenied from "@/components/ScanDenied";

describe("ScanDenied", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the signed-in email and switches accounts from the primary button", () => {
    const onUseDifferentEmail = vi.fn();
    render(
      <ScanDenied
        email="thandi.m@gmail.com"
        hasEvent
        onUseDifferentEmail={onUseDifferentEmail}
      />
    );

    expect(screen.getByRole("heading", { name: "This email isn't on the door team" })).toBeTruthy();
    const email = screen.getByText("thandi.m@gmail.com");
    expect(email.className).toContain("break-all");
    expect(screen.getByText(/for this event/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Use a different email" }));
    expect(onUseDifferentEmail).toHaveBeenCalledTimes(1);
    const home = screen.getByRole("link", { name: "Back to tikiti.fun" });
    expect(home.getAttribute("href")).toBe("https://tikiti.fun");
  });

  it("says the email is not on any event when the scan has no event", () => {
    render(<ScanDenied email="guest@example.com" hasEvent={false} onUseDifferentEmail={() => undefined} />);
    expect(screen.getByText(/any event's door team yet/)).toBeTruthy();
  });
});