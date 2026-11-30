import { describe, expect, it } from "vitest";
import {
  citiesWithEvents,
  filterPublicEvents,
  type ListedEvent,
} from "@/utils/eventListingFilters";

const NOW = new Date("2026-11-30T12:00:00.000Z");

const EVENTS: ListedEvent[] = [
  {
    title: "Harbour lights",
    description: "Night market",
    location: "Durban beachfront",
    price: 0,
    date: "2026-12-12T18:00:00.000Z",
  },
  {
    title: "Jazz in the park",
    description: "Live band",
    location: "Johannesburg",
    price: 150,
    date: "2026-12-20T16:00:00.000Z",
  },
  {
    title: "Old year's picnic",
    description: "Already happened",
    location: "Cape Town gardens",
    price: 80,
    date: "2026-06-01T10:00:00.000Z",
  },
  {
    title: "Studio session",
    description: "Indoor",
    location: "Pretoria",
    price: 40,
    date: "2027-01-04T10:00:00.000Z",
  },
];

describe("filterPublicEvents", () => {
  it("keeps past events until upcoming is turned on", () => {
    const all = filterPublicEvents(EVENTS, {
      searchTerm: "",
      filterPrice: "all",
      upcomingOnly: false,
      now: NOW,
    });
    expect(all).toHaveLength(4);
    const upcoming = filterPublicEvents(EVENTS, {
      searchTerm: "",
      filterPrice: "all",
      upcomingOnly: true,
      now: NOW,
    });
    expect(upcoming.map((event) => event.title)).toEqual([
      "Harbour lights",
      "Jazz in the park",
      "Studio session",
    ]);
  });

  it("combines search, price and city text", () => {
    const freeDurban = filterPublicEvents(EVENTS, {
      searchTerm: "Durban",
      filterPrice: "free",
      upcomingOnly: true,
      now: NOW,
    });
    expect(freeDurban.map((event) => event.title)).toEqual(["Harbour lights"]);

    const paidSearch = filterPublicEvents(EVENTS, {
      searchTerm: "jazz",
      filterPrice: "paid",
      upcomingOnly: false,
      now: NOW,
    });
    expect(paidSearch.map((event) => event.title)).toEqual(["Jazz in the park"]);

    const pastPaidCity = filterPublicEvents(EVENTS, {
      searchTerm: "Cape Town",
      filterPrice: "paid",
      upcomingOnly: true,
      now: NOW,
    });
    expect(pastPaidCity).toHaveLength(0);
  });

  it("only offers city chips that match a listed location", () => {
    expect(citiesWithEvents(EVENTS)).toEqual(["Durban", "Johannesburg", "Cape Town"]);
    expect(citiesWithEvents([{ location: "Pretoria" }])).toEqual([]);
  });
});
