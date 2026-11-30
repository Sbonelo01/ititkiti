"use client";
import { useState, useEffect, Suspense, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import Link from "next/link";
import Image from "next/image";
import {
  CalendarIcon,
  MapPinIcon,
  TicketIcon,
  MagnifyingGlassIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { EventsPageSkeleton } from "@/components/AppLoadingSkeleton";
import EventCategoryBadge from "@/components/EventCategoryBadge";
import { CtaLink } from "@/components/ui/CtaButton";
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS } from "@/constants/eventCategories";
import { SELL_PATH } from "@/constants/landing";
import { formatZar } from "@/constants/pricing";
import { selectCatalogRows } from "@/lib/events/catalogEventColumns";
import { citiesWithEvents, filterPublicEvents, type PriceFilter } from "@/utils/eventListingFilters";
import { formatEventWhen, isUpcomingListing, splitEventsByTime } from "@/utils/upcomingEvents";

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  price: number;
  total_tickets: number;
  organizer_id: string;
  poster_url?: string;
  category?: string | null;
}


export default function EventsPageClient({ initialEvents = [] }: { initialEvents?: Event[] }) {
  return (
    <Suspense fallback={<EventsPageSkeleton />}>
      <EventsPageContent initialEvents={initialEvents} />
    </Suspense>
  );
}

function EventsPageContent({ initialEvents = [] }: { initialEvents?: Event[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const [loading, setLoading] = useState(initialEvents.length === 0);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPrice, setFilterPrice] = useState<PriceFilter>("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const when = searchParams.get("when") === "past" ? "past" : "upcoming";

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const { data, error } = await selectCatalogRows<Event[]>((columns) =>
          supabase.from("events").select(columns).order("created_at", { ascending: false })
        );
        if (error) {
          console.error("Error fetching events:", error);
          return;
        }
        setEvents(data || []);
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setSearchTerm(q);
  }, [searchParams]);

  const { upcoming, past } = splitEventsByTime(events);
  const pool = when === "past" ? past : upcoming;
  const pricedEvents = filterPublicEvents(pool, {
    searchTerm,
    filterPrice,
    upcomingOnly: false,
  });
  const allEvents =
    filterCategory === "all"
      ? pricedEvents
      : pricedEvents.filter((event) => event.category === filterCategory);
  const filtersAreClear = !searchTerm && filterPrice === "all" && filterCategory === "all";
  const cityChips = citiesWithEvents(events);
  const pressedCity = cityChips.find(
    (city) => searchTerm.trim().toLowerCase() === city.toLowerCase()
  );

  const formatDate = (dateString: string) => formatEventWhen(dateString);
  const formatPrice = (price: number) => (price === 0 ? "Free" : formatZar(price));

  const setPriceFilter = (value: string) => {
    if (value === "all" || value === "free" || value === "paid") setFilterPrice(value);
  };

  const setWhen = (next: "upcoming" | "past") => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "past") params.set("when", "past");
    else params.delete("when");
    const query = params.toString();
    router.replace(query ? `/events?${query}` : "/events", { scroll: false });
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = document.getElementById("events-search");
    if (field instanceof HTMLInputElement) field.blur();
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
  };

  const chipClass = (pressed: boolean) =>
    pressed
      ? "inline-flex items-center rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-secondary"
      : "inline-flex items-center rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white ring-1 ring-white/25";

  if (loading) return <EventsPageSkeleton />;

  return (
    <div className="bg-base-200">
      <section className="on-dark relative overflow-hidden bg-secondary text-secondary-content">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.10] [background-image:radial-gradient(#fff_1.2px,transparent_1.2px)] [background-size:22px_22px]"
        />
        <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/25 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1.25fr_0.75fr] lg:py-10">
          <div>
            <p className="inline-flex rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-green-50 ring-1 ring-white/20">
              Events across South Africa
            </p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">Find your next event</h1>
            <p className="mt-3 max-w-xl text-base text-green-50 sm:text-lg">
              Pay securely and get your QR ticket on your phone. No queues for paper, no printing.
            </p>
            <form
              role="search"
              onSubmit={submitSearch}
              className="mt-6 flex max-w-2xl items-center gap-2 rounded-full bg-white p-1.5 pl-4 text-base-content shadow-xl shadow-black/10 ring-1 ring-black/5 focus-within:ring-4 focus-within:ring-accent/50"
            >
              <MagnifyingGlassIcon className="h-5 w-5 shrink-0 text-base-content/50" aria-hidden />
              <label htmlFor="events-search" className="sr-only">Search events</label>
              <input
                id="events-search"
                type="search"
                placeholder="Search events or cities"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-11 min-w-0 flex-1 bg-transparent text-base"
              />
              <button type="submit" className="btn btn-primary btn-pill h-11 min-h-11 shrink-0 px-5 font-bold [--size:2.75rem]">
                Search
              </button>
            </form>
            <div role="group" aria-label="Quick filters" className="mt-4 flex flex-wrap gap-2">
              <button type="button" aria-pressed={when === "upcoming"} onClick={() => setWhen("upcoming")} className={chipClass(when === "upcoming")}>
                Upcoming
              </button>
              <button type="button" aria-pressed={when === "past"} onClick={() => setWhen("past")} className={chipClass(when === "past")}>
                Past events
              </button>
              <button type="button" aria-pressed={filterPrice === "free"} onClick={() => setPriceFilter(filterPrice === "free" ? "all" : "free")} className={chipClass(filterPrice === "free")}>
                Free
              </button>
              <button type="button" aria-pressed={filterPrice === "paid"} onClick={() => setPriceFilter(filterPrice === "paid" ? "all" : "paid")} className={chipClass(filterPrice === "paid")}>
                Paid
              </button>
              {cityChips.map((city) => (
                <button
                  key={city}
                  type="button"
                  aria-pressed={pressedCity === city}
                  onClick={() => setSearchTerm(pressedCity === city ? "" : city)}
                  className={chipClass(pressedCity === city)}
                >
                  <MapPinIcon className="mr-1 h-4 w-4" aria-hidden />
                  {city}
                </button>
              ))}
            </div>
            <label htmlFor="events-category-filter" className="mt-3 block text-sm font-semibold text-green-50">
              Category
            </label>
            <select
              id="events-category-filter"
              value={filterCategory}
              onChange={(event) => setFilterCategory(event.target.value)}
              className="select mt-1 h-11 min-h-11 w-full max-w-xs bg-white text-base-content"
            >
              <option value="all">All categories</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {EVENT_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
            <p className="mt-4 text-sm text-green-50">
              Organising something?{" "}
              <Link href={SELL_PATH} className="font-bold text-white underline underline-offset-2">
                List your event free
              </Link>
              , you keep 100% of the ticket price.
            </p>
          </div>
          <div className="relative hidden min-h-[18rem] lg:block" aria-hidden>
            <picture>
              <source type="image/webp" srcSet="/marketing/events-hero-arrivals-480w.webp 480w, /marketing/events-hero-arrivals-800w.webp 800w" sizes="320px" />
              <img
                src="/marketing/events-hero-arrivals-800w.jpg"
                alt=""
                width={320}
                height={400}
                loading="lazy"
                decoding="async"
                className="photo-fade photo-fade--deep absolute right-0 top-0 h-full w-[78%] object-cover"
              />
            </picture>
            <picture>
              <source type="image/webp" srcSet="/marketing/events-hero-community-480w.webp 480w, /marketing/events-hero-community-800w.webp 800w" sizes="216px" />
              <img
                src="/marketing/events-hero-community-800w.jpg"
                alt=""
                width={216}
                height={270}
                loading="lazy"
                decoding="async"
                className="photo-fade photo-fade--deep absolute bottom-0 left-0 h-[72%] w-[54%] object-cover"
              />
            </picture>
            <span className="absolute bottom-8 right-6 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-secondary shadow-lg">
              QR ticket on your phone
            </span>
          </div>
        </div>
      </section>

      <div id="results" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-3xl font-extrabold tracking-tight text-base-content">
            {when === "past" ? "Past events" : "Upcoming events"}
          </h2>
          {allEvents.length > 0 ? (
            <p aria-live="polite" className="text-sm font-semibold text-base-content/70">
              {allEvents.length} {allEvents.length === 1 ? "event" : "events"}
            </p>
          ) : null}
        </div>

        {allEvents.length === 0 ? (
          <div className="mx-auto max-w-md py-10 text-center">
            <h3 className="text-2xl font-bold text-base-content">
              {when === "upcoming" && filtersAreClear
                ? "No upcoming events right now"
                : "No events found"}
            </h3>
            <p className="mt-3 text-base-content/70">
              {when === "upcoming" && filtersAreClear
                ? "Check back soon, or list yours free. You keep 100% of the ticket price."
                : "Try a different search or filter."}
            </p>
            {when === "upcoming" && filtersAreClear ? (
              <div className="mt-6 flex flex-col gap-3">
                <CtaLink href={SELL_PATH}>List your event free</CtaLink>
                <button type="button" className="btn btn-outline btn-pill" onClick={() => setWhen("past")}>
                  See past events
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {allEvents.map((event) => {
              const ended = !isUpcomingListing(event.date);
              return (
                <Link key={event.id} href={`/events/${event.id}`} className="group block">
                  <div className="card card-border h-full overflow-hidden bg-base-100 shadow-sm ring-1 ring-black/5">
                    {event.poster_url ? (
                      <div className="relative h-48 w-full overflow-hidden">
                        <Image
                          src={event.poster_url}
                          alt={event.title}
                          fill
                          className={`object-cover ${ended ? "grayscale-[60%]" : ""}`}
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                        {ended ? (
                          <span className="absolute left-3 top-3 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700">
                            Ended
                          </span>
                        ) : null}
                      </div>
                    ) : ended ? (
                      <div className="px-6 pt-6">
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700">Ended</span>
                      </div>
                    ) : null}
                    <div className="card-body p-6">
                      <EventCategoryBadge category={event.category} />
                      <h3 className="mb-3 line-clamp-2 text-xl font-bold text-base-content group-hover:text-primary">
                        {event.title}
                      </h3>
                      <p className="mb-4 line-clamp-3 text-sm text-base-content/70">{event.description}</p>
                      <div className="mb-4 space-y-3 text-sm text-base-content/70">
                        <div className="flex items-center">
                          <CalendarIcon className="mr-2 h-4 w-4 text-cta" />
                          {formatDate(event.date)}
                        </div>
                        <div className="flex items-center">
                          <MapPinIcon className="mr-2 h-4 w-4 text-cta" />
                          {event.location}
                        </div>
                        <div className="flex items-center">
                          <TicketIcon className="mr-2 h-4 w-4 text-cta" />
                          {formatPrice(event.price)}
                        </div>
                        {ended ? null : (
                          <div className="flex items-center">
                            <UserIcon className="mr-2 h-4 w-4 text-cta" />
                            {event.total_tickets} tickets available
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between border-t border-base-300 pt-4">
                        <span className={`text-2xl font-bold ${ended ? "text-gray-500" : "text-primary"}`}>
                          {formatPrice(event.price)}
                        </span>
                        {ended ? null : (
                          <span className="btn btn-primary btn-sm pointer-events-none">Get tickets</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
