import { isUpcomingListing } from "@/utils/upcomingEvents";

export const EVENT_CITY_CHIPS = ["Durban", "Johannesburg", "Cape Town"] as const;

export type EventCity = (typeof EVENT_CITY_CHIPS)[number];

export type PriceFilter = "all" | "free" | "paid";

export type ListedEvent = {
  title: string;
  description: string | null;
  location: string;
  price: number;
  date: string;
};

export type EventListingQuery = {
  searchTerm: string;
  filterPrice: PriceFilter;
  upcomingOnly: boolean;
  now?: Date;
};

export function eventMatchesPrice(price: number, filterPrice: PriceFilter): boolean {
  switch (filterPrice) {
    case "all":
      return true;
    case "free":
      return price === 0;
    case "paid":
      return price > 0;
    default: {
      const _exhaustive: never = filterPrice;
      return _exhaustive;
    }
  }
}

export function eventMatchesSearch(event: ListedEvent, searchTerm: string): boolean {
  const query = searchTerm.trim().toLowerCase();
  if (!query) return true;
  const title = event.title.toLowerCase();
  const description = (event.description ?? "").toLowerCase();
  const location = (event.location ?? "").toLowerCase();
  return title.includes(query) || description.includes(query) || location.includes(query);
}

/**
 * Search, price and optional upcoming filter. Upcoming is opt-in so past
 * listings stay visible until that chip is pressed.
 */
export function filterPublicEvents<T extends ListedEvent>(
  events: T[],
  query: EventListingQuery
): T[] {
  return events.filter((event) => {
    if (!eventMatchesSearch(event, query.searchTerm)) return false;
    if (!eventMatchesPrice(event.price, query.filterPrice)) return false;
    if (query.upcomingOnly && !isUpcomingListing(event.date, query.now)) return false;
    return true;
  });
}

/** City chips only render when some listed event's location contains the city. */
export function citiesWithEvents<T extends { location: string }>(events: T[]): EventCity[] {
  return EVENT_CITY_CHIPS.filter((city) =>
    events.some((event) => event.location.toLowerCase().includes(city.toLowerCase()))
  );
}
