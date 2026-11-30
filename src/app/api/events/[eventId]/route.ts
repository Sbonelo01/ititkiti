import { NextRequest, NextResponse } from "next/server";
import { declaredBodyTooLarge, readBoundedJson, REQUEST_LIMITS } from "@/server/http/boundedBody";
import { updateEventListingSchema } from "@/lib/events/eventListingFields";
import { requireOrganizerAuth } from "@/server/auth/sessionAuth";
import {
  loadOrganizerEventForEdit,
  updateOrganizerEventListing,
} from "@/server/events/updateOrganizerEvent";
import { applyRateLimit } from "@/utils/rateLimit";

type RouteContext = { params: Promise<{ eventId: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const rateLimited = await applyRateLimit(req, {
    keyPrefix: "events-edit-load",
    windowMs: 60_000,
    maxRequests: 60,
  });
  if (rateLimited) return rateLimited;

  const { eventId } = await context.params;
  const auth = await requireOrganizerAuth(req.headers.get("authorization"));
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const result = await loadOrganizerEventForEdit(auth.user.id, eventId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ event: result.event });
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const rateLimited = await applyRateLimit(req, {
    keyPrefix: "events-update",
    windowMs: 60_000,
    maxRequests: 20,
  });
  if (rateLimited) return rateLimited;

  const oversized = declaredBodyTooLarge(req, REQUEST_LIMITS.smallJsonBytes);
  if (oversized) return oversized;

  const { eventId } = await context.params;
  const auth = await requireOrganizerAuth(req.headers.get("authorization"));
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const bounded = await readBoundedJson(req, REQUEST_LIMITS.smallJsonBytes);
  if (!bounded.ok) return bounded.response;

  const parsed = updateEventListingSchema.safeParse(bounded.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const result = await updateOrganizerEventListing(auth.user.id, eventId, {
    category: parsed.data.category,
    organizerContactPhone: parsed.data.organizer_contact_phone,
    showContactPhone: parsed.data.show_contact_phone,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ event: result.event });
}
