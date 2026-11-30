import type { EventCategory } from "@/constants/eventCategories";
import { isEventCategory } from "@/constants/eventCategories";
import { isMissingEventColumnError } from "@/lib/events/catalogEventColumns";
import { normalizeSouthAfricanPhone } from "@/lib/events/contactPhone";
import { getSupabaseAdmin } from "@/server/supabaseAdmin";

const EDIT_COLUMNS =
  "id, title, description, date, location, price, total_tickets, organizer_id, category, organizer_contact_phone, show_contact_phone";

const EDIT_COLUMNS_LEGACY =
  "id, title, description, date, location, price, total_tickets, organizer_id";

export type OrganizerEditableEvent = {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  price: number;
  total_tickets: number;
  category: EventCategory | null;
  organizer_contact_phone: string | null;
  show_contact_phone: boolean;
};

export type OrganizerEventListingResult<T> =
  | { ok: true; event: T }
  | { ok: false; status: number; error: string };

export type UpdateOrganizerEventListingInput = {
  category: EventCategory | null;
  organizerContactPhone: string | null;
  showContactPhone: boolean;
};

type LookupRow = {
  id?: string;
  organizer_id?: string;
  title?: string;
  description?: string;
  date?: string;
  location?: string;
  price?: number | string;
  total_tickets?: number | string;
  category?: unknown;
  organizer_contact_phone?: unknown;
  show_contact_phone?: unknown;
};

function readNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function toEditableEvent(row: LookupRow): OrganizerEditableEvent {
  const phone =
    typeof row.organizer_contact_phone === "string"
      ? normalizeSouthAfricanPhone(row.organizer_contact_phone)
      : null;
  return {
    id: typeof row.id === "string" ? row.id : "",
    title: typeof row.title === "string" ? row.title : "",
    description: typeof row.description === "string" ? row.description : "",
    date: typeof row.date === "string" ? row.date : "",
    location: typeof row.location === "string" ? row.location : "",
    price: readNumber(row.price),
    total_tickets: readNumber(row.total_tickets),
    category: isEventCategory(row.category) ? row.category : null,
    organizer_contact_phone: phone,
    show_contact_phone: row.show_contact_phone === true && Boolean(phone),
  };
}

async function selectEventRow(eventId: string): Promise<{
  row: LookupRow | null;
  error: { code?: string; message?: string } | null;
}> {
  const supabase = getSupabaseAdmin();
  const extended = await supabase
    .from("events")
    .select(EDIT_COLUMNS)
    .eq("id", eventId)
    .maybeSingle();

  if (!isMissingEventColumnError(extended.error)) {
    return {
      row: (extended.data as LookupRow | null) ?? null,
      error: extended.error,
    };
  }

  const legacy = await supabase
    .from("events")
    .select(EDIT_COLUMNS_LEGACY)
    .eq("id", eventId)
    .maybeSingle();

  return {
    row: (legacy.data as LookupRow | null) ?? null,
    error: legacy.error,
  };
}

export async function loadOrganizerEventForEdit(
  userId: string,
  eventId: string
): Promise<OrganizerEventListingResult<OrganizerEditableEvent>> {
  const { row, error } = await selectEventRow(eventId);
  if (error || !row) {
    return { ok: false, status: 404, error: "Event not found" };
  }
  if (row.organizer_id !== userId) {
    return { ok: false, status: 403, error: "Forbidden" };
  }
  return { ok: true, event: toEditableEvent(row) };
}

export async function updateOrganizerEventListing(
  userId: string,
  eventId: string,
  input: UpdateOrganizerEventListingInput
): Promise<OrganizerEventListingResult<{ id: string }>> {
  const supabase = getSupabaseAdmin();
  const { data: existing, error: lookupError } = await supabase
    .from("events")
    .select("id, organizer_id")
    .eq("id", eventId)
    .maybeSingle();

  if (lookupError || !existing) {
    return { ok: false, status: 404, error: "Event not found" };
  }
  if (existing.organizer_id !== userId) {
    return { ok: false, status: 403, error: "Forbidden" };
  }

  const { error: updateError } = await supabase
    .from("events")
    .update({
      category: input.category,
      organizer_contact_phone: input.organizerContactPhone,
      show_contact_phone: input.showContactPhone,
    })
    .eq("id", eventId)
    .eq("organizer_id", userId);

  if (updateError) {
    if (isMissingEventColumnError(updateError)) {
      return {
        ok: false,
        status: 503,
        error: "Category and contact number are not available until the database update is applied",
      };
    }
    console.error("[update-event] listing update failed", {
      eventId,
      organizerId: userId,
      message: updateError.message,
    });
    return { ok: false, status: 500, error: "Failed to update event" };
  }

  return { ok: true, event: { id: eventId } };
}
