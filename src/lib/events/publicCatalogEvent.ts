import { isEventCategory, type EventCategory } from "@/constants/eventCategories";
import { normalizeSouthAfricanPhone } from "@/lib/events/contactPhone";

export type PublicCatalogEvent = {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  price: number;
  total_tickets: number;
  organizer_id: string;
  poster_url?: string | null;
  created_at?: string;
  category: EventCategory | null;
};

function asRecord(row: unknown): Record<string, unknown> {
  if (!row || typeof row !== "object") return {};
  return row as Record<string, unknown>;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

/** Allowlisted catalog fields. Contact numbers are never copied onto this object. */
export function toPublicCatalogEvent(row: unknown): PublicCatalogEvent {
  const record = asRecord(row);
  const poster = record.poster_url;
  return {
    id: readString(record.id),
    title: readString(record.title),
    description: readString(record.description),
    date: readString(record.date),
    location: readString(record.location),
    price: readNumber(record.price),
    total_tickets: readNumber(record.total_tickets),
    organizer_id: readString(record.organizer_id),
    poster_url: typeof poster === "string" ? poster : null,
    created_at: typeof record.created_at === "string" ? record.created_at : undefined,
    category: isEventCategory(record.category) ? record.category : null,
  };
}

/**
 * Number to render on the event page. Null unless the organiser opted in
 * and the stored value is a normalised South African number.
 */
export function publicContactPhoneFromRow(row: unknown): string | null {
  const record = asRecord(row);
  if (record.show_contact_phone !== true) return null;
  if (typeof record.organizer_contact_phone !== "string") return null;
  return normalizeSouthAfricanPhone(record.organizer_contact_phone);
}
