import { notFound } from "next/navigation";
import EventDetailClient from "@/components/EventDetailClient";
import JsonLd from "@/components/seo/JsonLd";
import { buildEventJsonLd } from "@/lib/seo/jsonLd";
import { fetchPublicOrganizerCard } from "@/server/events/fetchPublicOrganizer";
import {
  fetchPublicEventById,
  lowestTicketPrice,
  normalizePublicEventForClient,
} from "@/server/events/publicEvents";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EventDetailPage({ params }: PageProps) {
  const { id } = await params;
  const result = await fetchPublicEventById(id).catch(() => null);

  if (!result) {
    notFound();
  }

  const { event: rawEvent, ticketTypes, publicContactPhone } = result;
  const event = normalizePublicEventForClient(rawEvent);
  const minPrice = lowestTicketPrice(rawEvent, ticketTypes);
  const organizer = await fetchPublicOrganizerCard(rawEvent.organizer_id).catch(() => null);

  return (
    <>
      <JsonLd
        data={buildEventJsonLd({
          id: event.id,
          title: event.title,
          description: event.description,
          date: event.date,
          location: event.location,
          price: event.price,
          posterUrl: event.poster_url,
          lowestPrice: minPrice,
          publicOrganizer: organizer,
        })}
      />
      <EventDetailClient
        eventId={id}
        initialEvent={event}
        organizer={organizer}
        publicContactPhone={publicContactPhone}
        initialTicketTypes={ticketTypes.map((tt) => ({
          ...tt,
          description: tt.description ?? undefined,
        }))}
      />
    </>
  );
}
