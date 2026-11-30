import { describe, expect, it } from "vitest";
import {
  publicContactPhoneFromRow,
  toPublicCatalogEvent,
} from "@/lib/events/publicCatalogEvent";

const row = {
  id: "evt-1",
  title: "Jazz Night",
  description: "Live set",
  date: "2026-10-01T18:00:00.000Z",
  location: "Cape Town",
  price: 100,
  total_tickets: 40,
  organizer_id: "org-1",
  poster_url: "https://example.com/poster.jpg",
  created_at: "2026-09-01T00:00:00.000Z",
  category: "music",
  organizer_contact_phone: "+27821234567",
  show_contact_phone: false,
  private_notes: "do not leak",
};

describe("public event contact display", () => {
  it("hides the contact number unless the organiser opted in", () => {
    expect(publicContactPhoneFromRow(row)).toBeNull();
    expect(publicContactPhoneFromRow({ ...row, show_contact_phone: true })).toBe("+27821234567");
    expect(
      publicContactPhoneFromRow({
        ...row,
        show_contact_phone: true,
        organizer_contact_phone: "082 123 4567",
      })
    ).toBe("+27821234567");
    expect(
      publicContactPhoneFromRow({
        ...row,
        show_contact_phone: true,
        organizer_contact_phone: "call me",
      })
    ).toBeNull();
    expect(publicContactPhoneFromRow({ ...row, show_contact_phone: true, organizer_contact_phone: null })).toBeNull();
  });

  it("never copies the contact number onto the public catalog event", () => {
    const hidden = toPublicCatalogEvent(row);
    const shown = toPublicCatalogEvent({ ...row, show_contact_phone: true });

    expect(hidden.category).toBe("music");
    expect(shown.category).toBe("music");
    expect(hidden).not.toHaveProperty("organizer_contact_phone");
    expect(shown).not.toHaveProperty("organizer_contact_phone");
    expect(hidden).not.toHaveProperty("show_contact_phone");
    expect(JSON.stringify(shown)).not.toContain("+27821234567");
    expect(JSON.stringify(shown)).not.toContain("do not leak");
    expect(toPublicCatalogEvent({ ...row, category: "gigs" }).category).toBeNull();
  });
});
