import { describe, expect, it } from "vitest";
import { SCAN_APP_HREF, SCAN_DENIED_BODY, SCAN_DENIED_TITLE } from "@/constants/scanCopy";

describe("scan copy", () => {
  it("tells a signed-in visitor that Google alone does not grant a scan", () => {
    expect(SCAN_DENIED_TITLE).toBe("Access denied");
    expect(SCAN_DENIED_BODY).toContain("invite your email");
    expect(SCAN_DENIED_BODY).toContain("Signing in with Google does not grant access");
    expect(SCAN_APP_HREF).toBe("https://scan.tikiti.fun");
  });
});
