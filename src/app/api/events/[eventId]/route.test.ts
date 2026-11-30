import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, PATCH } from "./route";
import { requireOrganizerAuth } from "@/server/auth/sessionAuth";
import {
  loadOrganizerEventForEdit,
  updateOrganizerEventListing,
} from "@/server/events/updateOrganizerEvent";
import { resetRateLimitBucketsForTests } from "@/utils/rateLimit";

vi.mock("@/server/auth/sessionAuth", () => ({
  requireOrganizerAuth: vi.fn(),
}));

vi.mock("@/server/events/updateOrganizerEvent", () => ({
  loadOrganizerEventForEdit: vi.fn(),
  updateOrganizerEventListing: vi.fn(),
}));

const EVENT_ID = "550e8400-e29b-41d4-a716-446655440000";
const organizer = { id: "org-1", email: "org@test.com" };

const listing = {
  category: "nightlife",
  organizer_contact_phone: "082 123 4567",
  show_contact_phone: true,
};

describe("event listing update API", () => {
  beforeEach(() => {
    resetRateLimitBucketsForTests();
    vi.mocked(requireOrganizerAuth).mockReset();
    vi.mocked(loadOrganizerEventForEdit).mockReset();
    vi.mocked(updateOrganizerEventListing).mockReset();
    vi.mocked(requireOrganizerAuth).mockResolvedValue({
      ok: true,
      user: organizer,
    } as never);
  });

  function patch(payload: unknown) {
    return new NextRequest(`http://localhost/api/events/${EVENT_ID}`, {
      method: "PATCH",
      headers: {
        authorization: "Bearer token",
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  }

  function context() {
    return { params: Promise.resolve({ eventId: EVENT_ID }) };
  }

  it("accepts a category and normalises the contact number", async () => {
    vi.mocked(updateOrganizerEventListing).mockResolvedValue({
      ok: true,
      event: { id: EVENT_ID },
    });
    const res = await PATCH(patch(listing), context());
    expect(res.status).toBe(200);
    expect(updateOrganizerEventListing).toHaveBeenCalledWith("org-1", EVENT_ID, {
      category: "nightlife",
      organizerContactPhone: "+27821234567",
      showContactPhone: true,
    });
  });

  it("accepts a legacy event with no category or number", async () => {
    vi.mocked(updateOrganizerEventListing).mockResolvedValue({
      ok: true,
      event: { id: EVENT_ID },
    });
    const res = await PATCH(
      patch({ category: null, organizer_contact_phone: null, show_contact_phone: false }),
      context()
    );
    expect(res.status).toBe(200);
    expect(updateOrganizerEventListing).toHaveBeenCalledWith("org-1", EVENT_ID, {
      category: null,
      organizerContactPhone: null,
      showContactPhone: false,
    });
  });

  it("rejects an unknown category, a bad number, and a public number with no phone", async () => {
    const unknown = await PATCH(patch({ ...listing, category: "gigs" }), context());
    const foreign = await PATCH(
      patch({ ...listing, organizer_contact_phone: "+44 20 7946 0958" }),
      context()
    );
    const shownWithoutNumber = await PATCH(
      patch({ category: "music", organizer_contact_phone: null, show_contact_phone: true }),
      context()
    );

    expect(unknown.status).toBe(400);
    expect(foreign.status).toBe(400);
    expect(shownWithoutNumber.status).toBe(400);
    expect(updateOrganizerEventListing).not.toHaveBeenCalled();
  });

  it("does not update when the caller is not an organiser", async () => {
    vi.mocked(requireOrganizerAuth).mockResolvedValue({
      ok: false,
      status: 403,
      error: "Organizer access required",
    });
    const res = await PATCH(patch(listing), context());
    expect(res.status).toBe(403);
    expect(updateOrganizerEventListing).not.toHaveBeenCalled();
  });

  it("returns the contact number from the owner load and hides it on forbidden", async () => {
    vi.mocked(loadOrganizerEventForEdit).mockResolvedValueOnce({
      ok: true,
      event: {
        id: EVENT_ID,
        title: "Jazz Night",
        description: "Live",
        date: "2026-10-01T18:00:00.000Z",
        location: "Cape Town",
        price: 100,
        total_tickets: 40,
        category: "music",
        organizer_contact_phone: "+27821234567",
        show_contact_phone: false,
      },
    });
    const owned = await GET(
      new NextRequest(`http://localhost/api/events/${EVENT_ID}`, {
        headers: { authorization: "Bearer token" },
      }),
      context()
    );
    expect(owned.status).toBe(200);
    expect(await owned.json()).toMatchObject({
      event: { organizer_contact_phone: "+27821234567", show_contact_phone: false, category: "music" },
    });

    vi.mocked(loadOrganizerEventForEdit).mockResolvedValueOnce({
      ok: false,
      status: 403,
      error: "Forbidden",
    });
    const forbidden = await GET(
      new NextRequest(`http://localhost/api/events/${EVENT_ID}`, {
        headers: { authorization: "Bearer token" },
      }),
      context()
    );
    expect(forbidden.status).toBe(403);
    expect(JSON.stringify(await forbidden.json())).not.toContain("+27821234567");
  });
});
