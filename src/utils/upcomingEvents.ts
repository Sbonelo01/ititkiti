import { isEventInFuture } from "@/utils/eventSchedule";

export function isUpcomingListing(dateIso: string, now: Date = new Date()): boolean {
  const eventStart = new Date(dateIso);
  if (Number.isNaN(eventStart.getTime())) {
    return false;
  }
  return isEventInFuture(dateIso, now);
}

export function selectUpcomingEvents<T extends { date: string }>(
  events: T[],
  now: Date = new Date()
): T[] {
  return events
    .filter((event) => isUpcomingListing(event.date, now))
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

/** South African date and 24-hour time, fixed to Johannesburg so the visitor's timezone cannot shift it. */
export function formatEventWhen(dateIso: string): string {
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const zone = "Africa/Johannesburg";
  const datePart = new Intl.DateTimeFormat("en-ZA", {
    timeZone: zone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-ZA", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return `${datePart} at ${timePart}`;
}

export function splitEventsByTime<T extends { date?: string | null }>(
  events: readonly T[],
  now: Date = new Date()
): { upcoming: T[]; past: T[] } {
  const upcoming: T[] = [];
  const past: T[] = [];
  for (const event of events) {
    if (!event.date || Number.isNaN(new Date(event.date).getTime())) {
      continue;
    }
    if (isUpcomingListing(event.date, now)) {
      upcoming.push(event);
    } else {
      past.push(event);
    }
  }
  upcoming.sort((a, b) => new Date(a.date ?? 0).getTime() - new Date(b.date ?? 0).getTime());
  past.sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime());
  return { upcoming, past };
}
