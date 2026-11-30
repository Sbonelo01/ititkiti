import { describe, expect, it } from "vitest";
import { SCAN_APP_HREF, SCAN_DENIED_BODY, SCAN_DENIED_TITLE } from "@/constants/scanCopy";

describe("scan copy", () => {
  it("points non-staff visitors at the public scanner", () => {
    expect(SCAN_DENIED_TITLE).toBe("This scanner is for Tikiti staff");
    expect(SCAN_DENIED_BODY).toContain("scan.tikiti.fun");
    expect(SCAN_APP_HREF).toBe("https://scan.tikiti.fun");
  });
});
