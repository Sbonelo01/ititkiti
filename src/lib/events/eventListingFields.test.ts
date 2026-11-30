import { describe, expect, it } from "vitest";
import {
  createEventListingSchema,
  updateEventListingSchema,
} from "@/lib/events/eventListingFields";

const validCreate = {
  category: "music",
  organizer_contact_phone: "082 123 4567",
  show_contact_phone: true,
};

describe("event listing schemas", () => {
  it("requires a category and a South African number when creating", () => {
    expect(createEventListingSchema.parse(validCreate)).toEqual({
      category: "music",
      organizer_contact_phone: "+27821234567",
      show_contact_phone: true,
    });
    expect(createEventListingSchema.parse({ ...validCreate, show_contact_phone: undefined }).show_contact_phone).toBe(
      false
    );
    expect(createEventListingSchema.safeParse({ ...validCreate, category: "gigs" }).success).toBe(false);
    expect(createEventListingSchema.safeParse({ ...validCreate, organizer_contact_phone: "" }).success).toBe(false);
    expect(
      createEventListingSchema.safeParse({ ...validCreate, organizer_contact_phone: "+1 202 555 0123" }).success
    ).toBe(false);
    expect(createEventListingSchema.safeParse({ category: "music" }).success).toBe(false);
  });

  it("allows existing events to omit a number and category, and still rejects bad values", () => {
    expect(
      updateEventListingSchema.parse({
        category: null,
        organizer_contact_phone: null,
        show_contact_phone: false,
      })
    ).toEqual({
      category: null,
      organizer_contact_phone: null,
      show_contact_phone: false,
    });
    expect(
      updateEventListingSchema.parse({
        category: "festivals",
        organizer_contact_phone: "+27 82 123 4567",
        show_contact_phone: false,
      }).organizer_contact_phone
    ).toBe("+27821234567");
    expect(
      updateEventListingSchema.safeParse({
        category: "nope",
        organizer_contact_phone: null,
        show_contact_phone: false,
      }).success
    ).toBe(false);
    expect(
      updateEventListingSchema.safeParse({
        category: null,
        organizer_contact_phone: "082",
        show_contact_phone: false,
      }).success
    ).toBe(false);
    expect(
      updateEventListingSchema.safeParse({
        category: "music",
        organizer_contact_phone: null,
        show_contact_phone: true,
      }).success
    ).toBe(false);
  });
});
