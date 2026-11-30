import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSupabaseAdmin } from "@/server/supabaseAdmin";
import {
  loadOrganizerEventForEdit,
  updateOrganizerEventListing,
} from "@/server/events/updateOrganizerEvent";

vi.mock("@/server/supabaseAdmin", () => ({
  getSupabaseAdmin: vi.fn(),
}));

const EVENT_ID = "550e8400-e29b-41d4-a716-446655440000";

function installSupabase(options: {
  row?: Record<string, unknown> | null;
  lookupError?: { message: string; code?: string } | null;
  updateError?: { message: string; code?: string } | null;
}) {
  const updates: unknown[] = [];
  const from = vi.fn(() => {
    const chain: Record<string, unknown> = {};
    const self = () => chain;
    chain.select = vi.fn(self);
    chain.eq = vi.fn(self);
    chain.update = vi.fn((payload: unknown) => {
      updates.push(payload);
      return chain;
    });
    chain.maybeSingle = vi.fn(async () => {
      if (options.lookupError) return { data: null, error: options.lookupError };
      return { data: options.row ?? null, error: null };
    });
    chain.then = (
      resolve: (value: unknown) => unknown,
      reject?: (reason: unknown) => unknown
    ) => Promise.resolve({ data: null, error: options.updateError ?? null }).then(resolve, reject);
    return chain;
  });
  vi.mocked(getSupabaseAdmin).mockReturnValue({ from } as never);
  return { updates };
}

describe("updateOrganizerEventListing", () => {
  beforeEach(() => {
    vi.mocked(getSupabaseAdmin).mockReset();
  });

  it("writes the category and normalised contact fields for the owner", async () => {
    const { updates } = installSupabase({
      row: { id: EVENT_ID, organizer_id: "org-1" },
    });
    const result = await updateOrganizerEventListing("org-1", EVENT_ID, {
      category: "comedy",
      organizerContactPhone: "+27821234567",
      showContactPhone: true,
    });
    expect(result).toEqual({ ok: true, event: { id: EVENT_ID } });
    expect(updates).toEqual([
      {
        category: "comedy",
        organizer_contact_phone: "+27821234567",
        show_contact_phone: true,
      },
    ]);
  });

  it("does not update another organiser's event", async () => {
    const { updates } = installSupabase({
      row: { id: EVENT_ID, organizer_id: "someone-else" },
    });
    const result = await updateOrganizerEventListing("org-1", EVENT_ID, {
      category: null,
      organizerContactPhone: null,
      showContactPhone: false,
    });
    expect(result).toEqual({ ok: false, status: 403, error: "Forbidden" });
    expect(updates).toEqual([]);
  });

  it("reports a missing column without claiming the write succeeded", async () => {
    installSupabase({
      row: { id: EVENT_ID, organizer_id: "org-1" },
      updateError: { code: "PGRST204", message: "Could not find the 'category' column of 'events'" },
    });
    const result = await updateOrganizerEventListing("org-1", EVENT_ID, {
      category: "music",
      organizerContactPhone: "+27821234567",
      showContactPhone: false,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(503);
  });
});

describe("loadOrganizerEventForEdit", () => {
  beforeEach(() => {
    vi.mocked(getSupabaseAdmin).mockReset();
  });

  it("returns the contact number only to the owner", async () => {
    installSupabase({
      row: {
        id: EVENT_ID,
        organizer_id: "org-1",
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
    const owned = await loadOrganizerEventForEdit("org-1", EVENT_ID);
    expect(owned.ok).toBe(true);
    if (!owned.ok) return;
    expect(owned.event.organizer_contact_phone).toBe("+27821234567");
    expect(owned.event.show_contact_phone).toBe(false);
    expect(owned.event.category).toBe("music");

    const other = await loadOrganizerEventForEdit("org-2", EVENT_ID);
    expect(other).toEqual({ ok: false, status: 403, error: "Forbidden" });
    expect(JSON.stringify(other)).not.toContain("+27821234567");
  });
});
