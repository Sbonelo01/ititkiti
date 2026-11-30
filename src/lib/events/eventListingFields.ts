import { z } from "zod";
import { EVENT_CATEGORIES, type EventCategory } from "@/constants/eventCategories";
import { normalizeSouthAfricanPhone } from "@/lib/events/contactPhone";

export const eventCategorySchema = z.enum(EVENT_CATEGORIES);

const PHONE_MESSAGE = "Enter a South African number, like 082 123 4567 or +27 82 123 4567";

function normalizePhoneInput(value: string, ctx: z.RefinementCtx): string {
  const normalized = normalizeSouthAfricanPhone(value);
  if (!normalized) {
    ctx.addIssue({ code: "custom", message: PHONE_MESSAGE });
    return z.NEVER;
  }
  return normalized;
}

export const requiredContactPhoneSchema = z
  .string()
  .trim()
  .min(1, "Enter a contact number")
  .max(40)
  .transform((value, ctx) => normalizePhoneInput(value, ctx));

/** Empty and null clear the number. Any other value must be a valid SA number. */
export const nullableContactPhoneSchema = z
  .union([z.string().max(40), z.null()])
  .transform((value, ctx) => {
    if (value == null) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    return normalizePhoneInput(trimmed, ctx);
  });

export const nullableEventCategorySchema = z.union([eventCategorySchema, z.null()]);

export const createEventListingSchema = z.object({
  category: eventCategorySchema,
  organizer_contact_phone: requiredContactPhoneSchema,
  show_contact_phone: z.boolean().optional().default(false),
});

export const updateEventListingSchema = z
  .object({
    category: nullableEventCategorySchema,
    organizer_contact_phone: nullableContactPhoneSchema,
    show_contact_phone: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.show_contact_phone && !value.organizer_contact_phone) {
      ctx.addIssue({
        code: "custom",
        message: "Add a contact number before showing it on the event page",
        path: ["organizer_contact_phone"],
      });
    }
  });

export type CreateEventListing = {
  category: EventCategory;
  organizerContactPhone: string;
  showContactPhone: boolean;
};

export type UpdateEventListing = {
  category: EventCategory | null;
  organizerContactPhone: string | null;
  showContactPhone: boolean;
};
