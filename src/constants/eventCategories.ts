/**
 * Fixed event categories for South African listings.
 * Slugs are stored on public.events.category. The CHECK constraint in
 * supabase/migrations/20261130120000_event_category_and_contact_phone.sql
 * must list the same values.
 */

export const EVENT_CATEGORIES = [
  "music",
  "nightlife",
  "comedy",
  "arts_culture",
  "food_drink",
  "sports_fitness",
  "business_networking",
  "education_workshops",
  "community",
  "family_kids",
  "religious_spiritual",
  "festivals",
  "other",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  music: "Music",
  nightlife: "Nightlife",
  comedy: "Comedy",
  arts_culture: "Arts & culture",
  food_drink: "Food & drink",
  sports_fitness: "Sports & fitness",
  business_networking: "Business & networking",
  education_workshops: "Education & workshops",
  community: "Community",
  family_kids: "Family & kids",
  religious_spiritual: "Religious & spiritual",
  festivals: "Festivals",
  other: "Other",
};

const CATEGORY_SET: ReadonlySet<string> = new Set(EVENT_CATEGORIES);

export function isEventCategory(value: unknown): value is EventCategory {
  return typeof value === "string" && CATEGORY_SET.has(value);
}

export function eventCategoryLabel(value: unknown): string | null {
  if (!isEventCategory(value)) return null;
  return EVENT_CATEGORY_LABELS[value];
}
