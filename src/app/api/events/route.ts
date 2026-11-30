import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { declaredBodyTooLarge, readBoundedJson, REQUEST_LIMITS } from "@/server/http/boundedBody";
import { applyRateLimit } from "@/utils/rateLimit";
import { createEventListingSchema } from "@/lib/events/eventListingFields";
import { requireOrganizerAuth } from "@/server/auth/sessionAuth";
import { createOrganizerEvent } from "@/server/events/createOrganizerEvent";

const ticketTypeSchema = z.object({
  name: z.string().trim().min(1).max(200),
  price: z.number().finite().min(0),
  quantity: z.number().int().positive(),
  description: z.string().trim().max(2000).nullable().optional(),
});

const bodySchema = z.object({
  title: z.string().trim().min(1).max(300),
  description: z.string().trim().min(1).max(20000),
  date: z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Invalid date",
  }),
  location: z.string().trim().min(1).max(1000),
  poster_url: z.string().trim().url().max(2000),
  ticket_types: z.array(ticketTypeSchema).min(1).max(100),
}).extend(createEventListingSchema.shape);

export async function POST(req: NextRequest) {
  const rateLimited = await applyRateLimit(req, {
    keyPrefix: "events-create",
    windowMs: 60_000,
    maxRequests: 8,
  });
  if (rateLimited) return rateLimited;

  const oversized = declaredBodyTooLarge(req, REQUEST_LIMITS.eventCreateBytes);
  if (oversized) return oversized;

  const auth = await requireOrganizerAuth(req.headers.get("authorization"));
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const bounded = await readBoundedJson(req, REQUEST_LIMITS.eventCreateBytes);
    if (!bounded.ok) return bounded.response;

    const parsed = bodySchema.safeParse(bounded.value);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const result = await createOrganizerEvent(auth.user, {
      title: parsed.data.title,
      description: parsed.data.description,
      date: parsed.data.date,
      location: parsed.data.location,
      posterUrl: parsed.data.poster_url,
      category: parsed.data.category,
      organizerContactPhone: parsed.data.organizer_contact_phone,
      showContactPhone: parsed.data.show_contact_phone,
      ticketTypes: parsed.data.ticket_types.map((ticket) => ({
        name: ticket.name,
        price: ticket.price,
        quantity: ticket.quantity,
        description: ticket.description ?? null,
      })),
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      {
        event: result.event,
        welcomeEmail: result.welcomeEmail,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
