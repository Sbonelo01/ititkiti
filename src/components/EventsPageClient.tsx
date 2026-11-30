"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import Link from "next/link";
import Image from "next/image";
import { 
  CalendarIcon, 
  MapPinIcon, 
  TicketIcon, 
  MagnifyingGlassIcon,
  ArrowRightIcon,
  UserIcon,
  PlayIcon
} from '@heroicons/react/24/outline';
import { EventsPageSkeleton } from "@/components/AppLoadingSkeleton";
import AudienceSplit from "@/components/AudienceSplit";
import EventCategoryBadge from "@/components/EventCategoryBadge";
import { CtaLink } from "@/components/ui/CtaButton";
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS } from "@/constants/eventCategories";
import { selectCatalogRows } from "@/lib/events/catalogEventColumns";

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  price: number;
  total_tickets: number;
  organizer_id: string;
  // Assuming a poster_url might be present from the CreateEvent page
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
  const searchParams = useSearchParams();
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const [loading, setLoading] = useState(initialEvents.length === 0);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPrice, setFilterPrice] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setSearchTerm(q);
  }, [searchParams]);

  // Auto-advance carousel
  useEffect(() => {
    if (events.length > 0) {
      const interval = setInterval(() => {
        setCurrentCarouselIndex((prev) =>
          prev === Math.min(4, events.length - 1) ? 0 : prev + 1
        );
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [events.length]);

  const fetchEvents = async () => {
    try {
      console.log('Fetching events...'); // Debug log
      
      const { data, error } = await selectCatalogRows<Event[]>((columns) =>
        supabase.from("events").select(columns).order("created_at", { ascending: false })
      );

      console.log('Query result:', { data, error }); // Debug log

      if (error) {
        console.error('Error fetching events:', error);
        return;
      }

      console.log('Fetched events:', data); // Debug log
      setEvents(data || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          event.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesPrice = true;
    if (filterPrice === "free") {
      matchesPrice = event.price === 0;
    } else if (filterPrice === "paid") {
      matchesPrice = event.price > 0;
    }

    const matchesCategory =
      filterCategory === "all" || event.category === filterCategory;

    return matchesSearch && matchesPrice && matchesCategory;
  });

  const latestEvents = events.slice(0, Math.min(5, events.length));
  const allEvents = filteredEvents;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatPrice = (price: number) => {
    if (price === 0) return 'Free';
    return `R${price.toFixed(2)}`;
  };

  if (loading) {
    return <EventsPageSkeleton />;
  }

  return (
    <div className="min-h-screen bg-base-200">
      <section className="bg-gradient-to-br from-secondary to-primary py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">Find your next event</h1>
          <p className="text-primary-content/80 mb-6 max-w-xl mx-auto">
            Instant QR tickets after checkout — no queues, no paper.
          </p>
          <div className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-2 rounded-box bg-base-100 p-2 shadow-lg">
            <label htmlFor="events-search" className="label sr-only">Search events</label>
            <input
              id="events-search"
              type="search"
              placeholder="Search by name, city, or venue…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input flex-1"
            />
          </div>
          <div className="mt-6 flex justify-center">
            <AudienceSplit compact />
          </div>
        </div>
      </section>
  
      {/* Latest Events Carousel Section */}
      {latestEvents.length > 0 && (
        <section className="bg-gradient-to-br from-primary via-primary to-secondary py-16 shadow-2xl relative overflow-hidden">
          {/* Animated background elements */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 left-10 w-20 h-20 bg-base-100 rounded-full animate-bounce"></div>
            <div className="absolute top-20 right-20 w-16 h-16 bg-base-100/70 rounded-full animate-pulse"></div>
            <div className="absolute bottom-10 left-1/4 w-12 h-12 bg-base-100/50 rounded-full animate-spin"></div>
            <div className="absolute bottom-20 right-1/3 w-14 h-14 bg-base-100/60 rounded-full animate-bounce"></div>
          </div>
          
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 relative z-10">
              <h2 className="text-3xl sm:text-5xl font-bold text-white mb-4">
                Latest events
              </h2>
              <p className="text-xl text-white/90 mb-8">
                Discover the newest events happening around you
              </p>
            </div>

            <div className="relative">
              <div className="overflow-hidden rounded-2xl">
                <div
                  className="flex transition-transform duration-500 ease-in-out"
                  style={{ transform: `translateX(-${currentCarouselIndex * 100}%)` }}
                >
                  {latestEvents.map((event) => (
                    <div key={event.id} className="w-full flex-shrink-0">
                      <div className="card card-border bg-white/10 backdrop-blur-sm shadow-2xl mx-2 sm:mx-4 border-white/20">
                        <div className="card-body p-4 sm:p-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-center">
                          <div className="relative pt-8 sm:pt-0">
                            <div className="absolute top-0 right-0 z-10">
                              <span className="badge badge-ghost bg-base-100 text-primary shadow-lg">
                                {event.total_tickets} tickets
                              </span>
                            </div>
                            <div className="mb-3">
                              <EventCategoryBadge category={event.category} tone="onPrimary" />
                            </div>
                            <h3 className="text-2xl sm:text-4xl font-bold text-white mb-3 sm:mb-4 leading-tight pr-16 sm:pr-0">
                              {event.title}
                            </h3>
                            <p className="text-white/90 mb-4 sm:mb-6 line-clamp-2 sm:line-clamp-3 text-base sm:text-lg">
                              {event.description}
                            </p>
                            <div className="space-y-2 sm:space-y-4 mb-4 sm:mb-6 text-sm sm:text-base">
                              <div className="flex items-center text-white/90">
                                <CalendarIcon className="h-5 w-5 mr-2 sm:mr-3 shrink-0 text-white" />
                                <span className="truncate">{formatDate(event.date)}</span>
                              </div>
                              <div className="flex items-center text-white/90">
                                <MapPinIcon className="h-5 w-5 mr-2 sm:mr-3 shrink-0 text-white" />
                                <span className="truncate">{event.location}</span>
                              </div>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <span className="text-2xl sm:text-3xl font-bold text-white">
                                {formatPrice(event.price)}
                              </span>
                              <Link
                                href={`/events/${event.id}`}
                                className="btn btn-pill bg-base-100 text-primary border-base-100 hover:bg-base-200 w-full sm:w-auto shadow-lg gap-2 touch-target"
                              >
                                Get tickets
                                <PlayIcon className="h-4 w-4" aria-hidden />
                              </Link>
                            </div>
                          </div>
                          
                          <div className="hidden lg:flex relative rounded-box p-8 text-center flex-col justify-center items-center h-full shadow-2xl overflow-hidden min-h-[14rem]">
                            {event.poster_url && (
                              <div className="absolute inset-0">
                                <Image
                                  src={event.poster_url}
                                  alt={event.title + " poster"}
                                  fill
                                  className="object-cover"
                                />
                                <div className="absolute inset-0 bg-opacity-60"></div>
                              </div>
                            )}
                            <div className="relative z-10">
                              <div className="text-7xl font-bold text-white mb-2">
                                {event.total_tickets}
                              </div>
                              <div className="text-white/90 text-lg">Tickets Available</div>
                            </div>
                          </div>
                        </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Carousel Navigation */}
              <div className="flex justify-center mt-8 space-x-3">
                {latestEvents.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setCurrentCarouselIndex(index)}
                    aria-label={`Show event ${index + 1}`}
                    className={`h-2.5 w-2.5 sm:w-4 sm:h-4 rounded-full transition-colors duration-200 touch-target ${
                      index === currentCarouselIndex
                        ? "bg-white shadow-lg"
                        : "bg-white/50 hover:bg-white/70"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* All Events Section */}
      <main className="max-w-7xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-base-content mb-4">
              All Events
            </h2>
            <p className="text-base-content/70 text-lg">
              Discover amazing events happening around you
            </p>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-6 mb-8">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-base-content/40" />
              </div>
              <label htmlFor="events-list-search" className="label sr-only">Search events</label>
              <input
                id="events-list-search"
                type="text"
                placeholder="Search events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input w-full pr-12 shadow-lg"
              />
            </div>
            <label htmlFor="events-price-filter" className="label sr-only">Filter by price</label>
            <select
              id="events-price-filter"
              value={filterPrice}
              onChange={(e) => setFilterPrice(e.target.value)}
              className="select w-full sm:w-auto shadow-lg"
            >
              <option value="all">All Prices</option>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
            <label htmlFor="events-category-filter" className="label sr-only">Filter by category</label>
            <select
              id="events-category-filter"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="select w-full sm:w-auto shadow-lg"
            >
              <option value="all">All categories</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {EVENT_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {allEvents.length === 0 ? (
          <div className="text-center py-16">
            <div className="card card-border bg-base-100 shadow-md max-w-md mx-auto">
              <div className="card-body items-center text-center">
              <MagnifyingGlassIcon className="h-16 w-16 text-base-content/30 mx-auto mb-4" aria-hidden />
              <h3 className="text-2xl font-bold text-base-content mb-4">No events found</h3>
              <p className="text-base-content/70 mb-6">
                {searchTerm || filterPrice !== "all" || filterCategory !== "all"
                  ? "Try a different search term or browse all events."
                  : "No events are live yet — be the first to sell tickets on Tikiti."}
              </p>
              {!searchTerm && filterPrice === "all" && filterCategory === "all" && (
                <CtaLink href="/dashboard/create-event" variant="primary" className="w-full">
                  Create the first event
                </CtaLink>
              )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {allEvents.map((event) => (
              <Link key={event.id} href={`/events/${event.id}`} className="block group">
                <div className="card card-border bg-base-100 shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 h-full">
                  {event.poster_url && (
                    <div className="relative w-full h-48 overflow-hidden">
                      <Image
                        src={event.poster_url}
                        alt={event.title}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-300"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        priority={true}
                      />
                    </div>
                  )}
                  <div className="card-body p-6">
                    <EventCategoryBadge category={event.category} />
                    <h3 className="text-xl font-bold text-base-content mb-3 line-clamp-2 group-hover:text-primary transition-colors duration-200">
                      {event.title}
                    </h3>
                    <p className="text-base-content/70 text-sm mb-4 line-clamp-3">
                      {event.description}
                    </p>
                    
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center text-sm text-base-content/70">
                        <CalendarIcon className="h-4 w-4 mr-2 text-primary" />
                        {formatDate(event.date)}
                      </div>
                      <div className="flex items-center text-sm text-base-content/70">
                        <MapPinIcon className="h-4 w-4 mr-2 text-info" />
                        {event.location}
                      </div>
                      <div className="flex items-center text-sm text-base-content/70">
                        <TicketIcon className="h-4 w-4 mr-2 text-secondary" />
                        {formatPrice(event.price)}
                      </div>
                      <div className="flex items-center text-sm text-base-content/70">
                        <UserIcon className="h-4 w-4 mr-2 text-warning" />
                        {event.total_tickets} tickets available
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-4 border-t border-base-300">
                      <span className="text-2xl font-bold text-primary">
                        {formatPrice(event.price)}
                      </span>
                      <span className="btn btn-primary btn-sm gap-2 pointer-events-none">
                        Get tickets
                        <ArrowRightIcon className="h-4 w-4" aria-hidden />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}