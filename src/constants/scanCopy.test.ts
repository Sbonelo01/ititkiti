import { describe, expect, it } from "vitest";
import {
  SCAN_DENIED_HOME_HREF,
  SCAN_DENIED_HOME_LABEL,
  SCAN_DENIED_SWITCH_LABEL,
  SCAN_DENIED_TITLE,
  scanDeniedBody,
  scanDeniedSignedInAs,
} from "@/constants/scanCopy";

describe("scan copy", () => {
  it("names the signed-in email and the next step", () => {
    expect(SCAN_DENIED_TITLE).toBe("This email isn't on the door team");
    expect(SCAN_DENIED_SWITCH_LABEL).toBe("Use a different email");
    expect(SCAN_DENIED_HOME_LABEL).toBe("Back to tikiti.fun");
    expect(SCAN_DENIED_HOME_HREF).toBe("https://tikiti.fun");
    expect(scanDeniedSignedInAs("thandi.m@gmail.com")).toBe("Signed in as thandi.m@gmail.com");
  });

  it("says this event when a scan is for one event, and any event's door team otherwise", () => {
    expect(scanDeniedBody(true)).toContain("for this event");
    expect(scanDeniedBody(true)).not.toContain("any event's door team");
    expect(scanDeniedBody(false)).toBe(
      "This email isn't on any event's door team yet. Ask the organiser to add it under Door team, or sign in with the email they added. Google or password both work once the email matches."
    );
  });
});
