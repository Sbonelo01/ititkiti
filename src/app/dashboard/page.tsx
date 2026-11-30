"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { supabase } from "@/utils/supabaseClient";
import { getProductRole } from "@/utils/roles";
import { isSuperAdminUser } from "@/utils/superAdmin";
import { User } from "@supabase/supabase-js";
import Link from "next/link";
import AdminEventSalesPage from "@/components/admin/AdminEventSalesPage";
import { QRCodeCanvas } from "qrcode.react";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import Image from "next/image";
import { computeBuyerServiceFeeZar } from "@/constants/pricing";
import { listInvoices } from "@/utils/invoicesApi";
import type { OrganizerInvoiceRecord } from "@/server/invoices/types";
import EventShareBar from "@/components/EventShareBar";
import EventInvoiceActions from "@/components/EventInvoiceActions";
import EventOnboardingChecklist from "@/components/EventOnboardingChecklist";
import InvoiceStatusPill from "@/components/InvoiceStatusPill";
import ScannerCallout from "@/components/ScannerCallout";
import { getEventInvoiceUi } from "@/server/invoices/invoiceEligibility";
import {
  ORGANIZER_COPY,
  organizerInvoicePill,
  payoutProfileFromMetadata,
} from "@/constants/organizerCopy";
import { 
  CalendarIcon, 
  MapPinIcon, 
  TicketIcon, 
  // ClockIcon, 
  UserIcon, 
  EnvelopeIcon, 
  DocumentTextIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  UserGroupIcon,
  EyeIcon,
  ArrowLeftIcon,
  QrCodeIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  BanknotesIcon
} from '@heroicons/react/24/outline';

interface DashboardEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  price: number;
  total_tickets: number;
  organizer_id: string;
  poster_url?: string;
}

interface DashboardTicket {
  id: string;
  event_id: string;
  attendee_name: string;
  email: string;
  qr_code_data: string;
  used: boolean;
  payment_status: string;
  created_at: string;
  events?: DashboardEvent;
}

function DashboardContent() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  const router = useRouter();
  const ownAccount = useSearchParams().get("view") === "mine";

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/");
        return;
      }

      setUser(session.user);
      setUserRole(getProductRole(session.user));
      setLoading(false);
    };

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT") {
        router.push("/");
      } else if (session) {
        setUser(session.user);
        setUserRole(getProductRole(session.user));
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-base-200">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary" aria-hidden />
          <p className="mt-4 text-lg font-medium text-base-content/70">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (isSuperAdminUser(user) && !ownAccount) {
    return <AdminEventSalesPage embedded />;
  }

  const personalDashboard =
    userRole === "organizer" ? (
      <OrganizerDashboard user={user} router={router} />
    ) : (
      <AttendeeDashboard user={user} />
    );

  if (!isSuperAdminUser(user)) {
    return personalDashboard;
  }

  return (
    <div className="bg-base-200">
      <div className="bg-neutral px-4 py-3 text-sm text-neutral-content">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>This is your own account. Platform listings and sales are on the main dashboard.</p>
          <Link href="/dashboard" className="link link-hover inline-flex min-h-11 items-center font-semibold text-accent">
            Platform dashboard
          </Link>
        </div>
      </div>
      {personalDashboard}
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-base-200">
          <div className="text-center">
            <span className="loading loading-spinner loading-lg text-primary" aria-hidden />
            <p className="mt-4 text-lg font-medium text-base-content/70">Loading dashboard...</p>
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

interface EventSalesData {
  eventId: string;
  ticketsSold: number;
  revenue: number;
  profit: number;
  serviceFees: number;
  ticketTypeBreakdown: Record<string, { count: number; revenue: number }>;
}

interface SalesSummary {
  totalTicketsSold: number;
  totalRevenue: number;
  totalProfit: number;
  totalServiceFees: number;
}

function OrganizerDashboard({
  user,
  router,
}: {
  user: User;
  router: AppRouterInstance;
}) {
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [eventTicketCounts, setEventTicketCounts] = useState<Record<string, number>>({});
  const [eventSalesData, setEventSalesData] = useState<Record<string, EventSalesData>>({});
  const [salesSummary, setSalesSummary] = useState<SalesSummary>({
    totalTicketsSold: 0,
    totalRevenue: 0,
    totalProfit: 0,
    totalServiceFees: 0,
  });
  const [loadingSales, setLoadingSales] = useState(true);
  const [invoices, setInvoices] = useState<OrganizerInvoiceRecord[]>([]);

  const fetchOrganizerEvents = useCallback(async () => {
    try {
      console.log("Fetching organizer events for user:", user.id);

      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("organizer_id", user.id)
        .order("created_at", { ascending: false });

      console.log("Organizer events result:", { data, error });

      if (error) {
        console.error("Error fetching organizer events:", error);
        return;
      }

      setEvents(data || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchOrganizerEvents();
  }, [fetchOrganizerEvents]);

  useEffect(() => {
    async function fetchTicketCounts() {
      if (events.length === 0) return;
      const ids = events.map(e => e.id);
      const { data } = await supabase
        .from('tickets')
        .select('event_id')
        .in('event_id', ids)
        .eq('payment_status', 'paid');
      if (data) {
        const counts: Record<string, number> = {};
        data.forEach((row: { event_id: string }) => {
          counts[row.event_id] = (counts[row.event_id] || 0) + 1;
        });
        setEventTicketCounts(counts);
      }
    }
    fetchTicketCounts();
  }, [events]);

  useEffect(() => {
    async function fetchSalesData() {
      if (events.length === 0) {
        setLoadingSales(false);
        return;
      }

      try {
        const eventIds = events.map(e => e.id);
        
        // Fetch all paid tickets with their ticket type information
        const { data: tickets, error: ticketsError } = await supabase
          .from('tickets')
          .select(`
            id,
            event_id,
            ticket_type_id,
            payment_status,
            ticket_types (
              id,
              price
            )
          `)
          .in('event_id', eventIds)
          .eq('payment_status', 'paid');

        if (ticketsError) {
          console.error('Error fetching tickets:', ticketsError);
          setLoadingSales(false);
          return;
        }

        // Also fetch event prices for backward compatibility (tickets without ticket_type_id)
        const { data: eventsData } = await supabase
          .from('events')
          .select('id, price')
          .in('id', eventIds);

        const eventPriceMap: Record<string, number> = {};
        eventsData?.forEach(event => {
          eventPriceMap[event.id] = event.price;
        });

        // Calculate sales data per event
        const sales: Record<string, EventSalesData> = {};
        let totalTicketsSold = 0;
        let totalRevenue = 0;
        let totalServiceFees = 0;

        tickets?.forEach((ticket) => {
          const eventId = ticket.event_id;
          if (!sales[eventId]) {
            sales[eventId] = {
              eventId,
              ticketsSold: 0,
              revenue: 0,
              profit: 0,
              serviceFees: 0,
              ticketTypeBreakdown: {},
            };
          }

          // Get ticket price from ticket type or fallback to event price
          let ticketPrice = 0;
          if (ticket.ticket_type_id && Array.isArray(ticket.ticket_types) && ticket.ticket_types.length > 0) {
            // ticket_types is an array; use the first element's price
            ticketPrice = ticket.ticket_types[0]?.price || 0;
          } else if (!ticket.ticket_type_id && Array.isArray(ticket.ticket_types) && ticket.ticket_types.length > 0) {
            // If ticket_type_id is falsy but there is a ticket_types array (for legacy tickets), use first price
            ticketPrice = ticket.ticket_types[0]?.price || 0;
          } else {
            ticketPrice = eventPriceMap[eventId] || 0;
          }

          sales[eventId].ticketsSold += 1;
          sales[eventId].revenue += ticketPrice;
          
          const ticketTypeKey = ticket.ticket_type_id || 'default';
          if (!sales[eventId].ticketTypeBreakdown[ticketTypeKey]) {
            sales[eventId].ticketTypeBreakdown[ticketTypeKey] = { count: 0, revenue: 0 };
          }
          sales[eventId].ticketTypeBreakdown[ticketTypeKey].count += 1;
          sales[eventId].ticketTypeBreakdown[ticketTypeKey].revenue += ticketPrice;

          totalTicketsSold += 1;
          totalRevenue += ticketPrice;
          const buyerFee = computeBuyerServiceFeeZar(ticketPrice);
          totalServiceFees += buyerFee;
          sales[eventId].serviceFees += buyerFee;
        });

        // Organizers receive 100% of ticket face value; buyer-paid fees are Tikiti revenue.
        Object.keys(sales).forEach(eventId => {
          sales[eventId].profit = sales[eventId].revenue;
        });

        setEventSalesData(sales);
        setSalesSummary({
          totalTicketsSold,
          totalRevenue,
          totalProfit: totalRevenue,
          totalServiceFees,
        });
      } catch (error) {
        console.error('Error fetching sales data:', error);
      } finally {
        setLoadingSales(false);
      }
    }

    fetchSalesData();
  }, [events]);

  const fetchInvoices = useCallback(async () => {
    try {
      setInvoices(await listInvoices());
    } catch {
      setInvoices([]);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleDeleteEvent = async (eventId: string, posterUrl?: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this event? This action cannot be undone."
      )
    ) {
      return;
    }

    setDeletingEventId(eventId);

    try {
      if (posterUrl) {
        const path = posterUrl.split("/event-posters/")[1];
        if (path) {
          const { error: storageError } = await supabase.storage
            .from("event-posters")
            .remove([path]);
          if (storageError) {
            console.error("Error deleting poster from storage:", storageError);
          }
        }
      }

      const { error } = await supabase
        .from("events")
        .delete()
        .eq("id", eventId)
        .eq("organizer_id", user.id);

      if (error) {
        console.error("Error deleting event:", error);
        alert("Failed to delete event. Please try again.");
        return;
      }

      setEvents((prev) => prev.filter((event) => event.id !== eventId));
      console.log("Event deleted successfully");
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to delete event. Please try again.");
    } finally {
      setDeletingEventId(null);
    }
  };

  const handleEditEvent = (eventId: string) => {
    router.push(`/dashboard/edit-event/${eventId}`);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-ZA", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPrice = (price: number) => {
    if (price === 0) return "Free";
    return `R${price.toFixed(2)}`;
  };

  const payoutProfile = payoutProfileFromMetadata(user.email, user.user_metadata);
  const readyToInvoiceCount = events.filter((event) => {
    const ui = getEventInvoiceUi({
      eventDate: event.date,
      paidTicketCount: eventSalesData[event.id]?.ticketsSold ?? eventTicketCounts[event.id] ?? 0,
      invoices: invoices.filter((inv) => inv.event_id === event.id),
    });
    const pill = organizerInvoicePill(ui);
    return pill === "ready" || pill === "draft";
  }).length;

  return (
    <div className="bg-base-200">
      <div className="bg-primary text-primary-content">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="mb-2 text-4xl font-bold">Your Events</h1>
              <p className="text-primary-content/80">Manage and organize your events</p>
              {readyToInvoiceCount > 0 && (
                <p className="badge badge-accent mt-3 font-bold uppercase tracking-wide">
                  {ORGANIZER_COPY.invoice.readyChip}
                  {readyToInvoiceCount > 1 ? ` · ${readyToInvoiceCount}` : ""}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard/create-event"
              className="btn bg-base-100 text-primary"
            >
              <PlusIcon className="h-5 w-5" />
              Create New Event
            </Link>
            <Link
              href="/dashboard/invoices"
              className="btn btn-outline border-primary-content/40 text-primary-content"
            >
              <DocumentTextIcon className="h-5 w-5" aria-hidden />
              Invoices
            </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Sales Summary Cards */}
        {!loading && !loadingSales && events.length > 0 && (
          <div className="stats stats-vertical mb-8 w-full bg-base-100 shadow-md sm:stats-horizontal">
            <div className="stat">
              <div className="stat-figure text-primary">
                <TicketIcon className="h-8 w-8" />
              </div>
              <div className="stat-title">Total Tickets Sold</div>
              <div className="stat-value">{salesSummary.totalTicketsSold}</div>
            </div>

            <div className="stat">
              <div className="stat-figure text-primary">
                <CurrencyDollarIcon className="h-8 w-8" />
              </div>
              <div className="stat-title">Total Revenue</div>
              <div className="stat-value">{formatPrice(salesSummary.totalRevenue)}</div>
            </div>

            <div className="stat">
              <div className="stat-figure text-secondary">
                <BanknotesIcon className="h-8 w-8" />
              </div>
              <div className="stat-title">Service Fees</div>
              <div className="stat-value">{formatPrice(salesSummary.totalServiceFees)}</div>
            </div>

            <div className="stat">
              <div className="stat-figure text-primary">
                <ChartBarIcon className="h-8 w-8" />
              </div>
              <div className="stat-title">Total Profit</div>
              <div className="stat-value">{formatPrice(salesSummary.totalProfit)}</div>
            </div>
          </div>
        )}

        {!loading && events.length > 0 && (
          <div className="card card-border bg-base-100 shadow-md mb-8">
            <div className="card-body">
              <p className="!grow-0 text-sm text-base-content/70">{ORGANIZER_COPY.empty.scannerNotConnected}</p>
              <ScannerCallout />
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center">
            <span className="loading loading-spinner loading-lg text-primary" aria-hidden />
            <p className="mt-4 text-lg font-medium text-base-content/70">Loading events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 text-center">
            <div className="card card-border bg-base-100 shadow-md mx-auto max-w-md">
              <div className="card-body items-center text-center">
                <div className="text-6xl text-primary">🎉</div>
                <h2 className="text-2xl font-bold text-base-content">No events yet</h2>
                <p className="!grow-0 text-base-content/70">
                  {ORGANIZER_COPY.empty.noEvents}
                </p>
                <Link
                  href="/dashboard/create-event"
                  className="btn btn-primary"
                >
                  <PlusIcon className="h-5 w-5" />
                  Create Your First Event
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="card card-border bg-base-100 shadow-md overflow-hidden"
              >
                {event.poster_url && (
                  <figure className="relative h-48 w-full">
                    <Image
                      src={event.poster_url}
                      alt={event.title + " poster"}
                      fill
                      className="object-cover"
                    />
                  </figure>
                )}
                <div className="card-body">
                  <div className="mb-4 flex items-start justify-between gap-2">
                    <h3 className="card-title line-clamp-2 text-base-content">
                      {event.title}
                    </h3>
                    <div className="flex shrink-0 gap-2">
                      {(() => {
                        const ui = getEventInvoiceUi({
                          eventDate: event.date,
                          paidTicketCount:
                            eventSalesData[event.id]?.ticketsSold ??
                            eventTicketCounts[event.id] ??
                            0,
                          invoices: invoices.filter((inv) => inv.event_id === event.id),
                        });
                        const pill = organizerInvoicePill(ui);
                        return pill === "ready" || pill === "draft" ? (
                          <InvoiceStatusPill pill={pill} />
                        ) : null;
                      })()}
                      <Link
                        href={`/dashboard/edit-event/${event.id}#door-team`}
                        className="btn btn-outline btn-primary btn-sm btn-pill bg-base-100"
                      >
                        <UserGroupIcon className="h-4 w-4" aria-hidden />
                        Door team
                      </Link>
                      <button
                        onClick={() => handleEditEvent(event.id)}
                        className="btn btn-outline btn-sm btn-square"
                        title="Edit Event"
                      >
                        <PencilIcon className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteEvent(event.id, event.poster_url)}
                        disabled={deletingEventId === event.id}
                        className="btn btn-error btn-sm btn-square"
                        title="Delete Event"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p className="mb-4 !grow-0 line-clamp-3 text-sm text-base-content/70">
                    {event.description}
                  </p>

                  <div className="mb-4 space-y-3">
                    <div className="flex items-center text-sm text-base-content/70">
                      <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                      {formatDate(event.date)}
                    </div>
                    <div className="flex items-center text-sm text-base-content/70">
                      <MapPinIcon className="mr-2 h-4 w-4 text-primary" />
                      {event.location}
                    </div>
                    <div className="flex items-center text-sm text-base-content/70">
                      <TicketIcon className="mr-2 h-4 w-4 text-secondary" />
                      {event.total_tickets} tickets available
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-base-300 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-bold text-primary">
                        {formatPrice(event.price)}
                      </span>
                      {deletingEventId === event.id ? (
                        <span className="text-sm text-base-content/70">Deleting...</span>
                      ) : eventSalesData[event.id] ? (
                        eventSalesData[event.id].ticketsSold === 0 ? (
                          <p className="max-w-[14rem] text-right text-xs text-base-content/70">
                            {ORGANIZER_COPY.empty.noTicketSales}
                          </p>
                        ) : (
                          <div className="text-right">
                            <p className="text-sm text-base-content/70">
                              {eventSalesData[event.id].ticketsSold} sold
                            </p>
                            <p className="text-sm font-semibold text-primary">
                              Profit: {formatPrice(eventSalesData[event.id].profit)}
                            </p>
                          </div>
                        )
                      ) : eventTicketCounts[event.id] !== undefined ? (
                        eventTicketCounts[event.id] === 0 ? (
                          <p className="max-w-[14rem] text-right text-xs text-base-content/70">
                            {ORGANIZER_COPY.empty.noTicketSales}
                          </p>
                        ) : (
                          <div className="text-right">
                            <p className="text-sm text-base-content/70">
                              {eventTicketCounts[event.id]} sold
                            </p>
                          </div>
                        )
                      ) : null}
                    </div>

                    <EventShareBar
                      compact
                      eventId={event.id}
                      title={event.title}
                      dateLabel={formatDate(event.date)}
                      location={event.location}
                      priceLabel={formatPrice(event.price)}
                    />
                    <EventOnboardingChecklist
                      eventId={event.id}
                      eventDate={event.date}
                      settlementDone={invoices.some(
                        (inv) =>
                          inv.event_id === event.id &&
                          (inv.status === "issued" || inv.status === "paid")
                      )}
                    />
                    <EventInvoiceActions
                      eventId={event.id}
                      eventDate={event.date}
                      eventDateLabel={formatDate(event.date)}
                      paidTicketCount={
                        eventSalesData[event.id]?.ticketsSold ??
                        eventTicketCounts[event.id] ??
                        0
                      }
                      faceValue={eventSalesData[event.id]?.revenue ?? 0}
                      buyerFees={eventSalesData[event.id]?.serviceFees ?? 0}
                      invoices={invoices.filter((inv) => inv.event_id === event.id)}
                      profile={payoutProfile}
                      onChanged={fetchInvoices}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AttendeeDashboard({ user }: { user: User }) {
  const [tickets, setTickets] = useState<DashboardTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<DashboardTicket | null>(
    null
  );
  const [selectedEventTickets, setSelectedEventTickets] = useState<DashboardTicket[]>([]);
  const [showEventTickets, setShowEventTickets] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const fetchUserTickets = useCallback(async () => {
    try {
      console.log("Fetching tickets for user:", user.id);

      const { data, error } = await supabase
        .from("tickets")
        .select(
          `
          *,
          events (
            id,
            title,
            description,
            date,
            location,
            price,
            poster_url
          )
        `
        )
        .eq("email", user.email)
        .order("created_at", { ascending: false });

      console.log("User tickets result:", { data, error });

      if (error) {
        console.error("Error fetching tickets:", error);
        return;
      }

      setTickets(data || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchUserTickets();
  }, [fetchUserTickets]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-ZA", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPrice = (price: number) => {
    if (price === 0) return "Free";
    return `R${price.toFixed(2)}`;
  };

  const handleViewQR = (ticket: DashboardTicket) => {
    setSelectedTicket(ticket);
    setQrModalOpen(true);
  };

  const handleDownloadQR = () => {
    if (!selectedTicket) return;
    if (!qrRef.current) return;
    const canvas = qrRef.current.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `ticket-qr-${selectedTicket.id}.png`;
    link.click();
  };

  const groupedTickets = tickets.reduce((groups, ticket) => {
    if (!ticket.events) return groups;
    const eventId = ticket.events.id;
    if (!groups[eventId]) {
      groups[eventId] = {
        event: ticket.events,
        tickets: []
      };
    }
    groups[eventId].tickets.push(ticket);
    return groups;
  }, {} as Record<string, { event: DashboardEvent; tickets: DashboardTicket[] }>);

  const handleEventClick = (eventTickets: DashboardTicket[]) => {
    setSelectedEventTickets(eventTickets);
    setShowEventTickets(true);
  };

  const handleBackToEvents = () => {
    setShowEventTickets(false);
    setSelectedEventTickets([]);
  };

  return (
    <div className="bg-base-200">
      <div className="bg-primary text-primary-content">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="mb-2 text-4xl font-bold">My Tickets</h1>
              <p className="text-primary-content/80">Welcome back, {user.email}</p>
            </div>
            <Link
              href="/events"
              className="btn bg-base-100 text-primary"
            >
              <TicketIcon className="h-5 w-5" />
              Browse Events
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading ? (
          <div className="py-12 text-center">
            <span className="loading loading-spinner loading-lg text-primary" aria-hidden />
            <p className="mt-4 text-lg font-medium text-base-content/70">Loading tickets...</p>
          </div>
        ) : tickets.length === 0 ? (
          <div className="py-12 text-center">
            <div className="card card-border bg-base-100 shadow-md mx-auto max-w-md">
              <div className="card-body items-center text-center">
                <div className="text-6xl text-primary">🎫</div>
                <h2 className="text-2xl font-bold text-base-content">No Tickets Yet</h2>
                <p className="!grow-0 text-base-content/70">
                  You haven&apos;t purchased any tickets yet. Browse available events to get started!
                </p>
                <Link
                  href="/events"
                  className="btn btn-primary"
                >
                  <TicketIcon className="h-5 w-5" />
                  Browse Available Events
                </Link>
              </div>
            </div>
          </div>
        ) : showEventTickets ? (
          <div>
            <div className="mb-6 flex items-center">
              <button
                onClick={handleBackToEvents}
                className="btn btn-ghost mr-4 text-primary"
              >
                <ArrowLeftIcon className="h-4 w-4" />
                Back to Events
              </button>

              <h3 className="text-xl font-bold text-base-content">
                {selectedEventTickets[0]?.events?.title} - Tickets
              </h3>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {selectedEventTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="card card-border bg-base-100 shadow-md overflow-hidden"
                >
                  {ticket.events?.poster_url && (
                    <figure className="relative h-48 w-full">
                      <Image
                        src={ticket.events.poster_url}
                        alt={ticket.events.title + " poster"}
                        fill
                        className="object-cover"
                      />
                    </figure>
                  )}
                  <div className="card-body">
                    <div className="mb-4 flex items-start justify-between">
                      <h3 className="card-title text-base-content">
                        Ticket #{ticket.id.slice(-6)}
                      </h3>
                      <div className="flex flex-col items-end gap-2">
                        <span
                          className={`badge badge-soft ${
                            ticket.payment_status === "paid"
                              ? "badge-success"
                              : "badge-error"
                          }`}
                        >
                          {ticket.payment_status === "paid" ? "Paid" : "Unpaid"}
                        </span>
                        <span
                          className={`badge badge-soft ${
                            ticket.used ? "badge-neutral" : "badge-info"
                          }`}
                        >
                          {ticket.used ? "Used" : "Active"}
                        </span>
                      </div>
                    </div>

                    {ticket.events && (
                      <div className="mb-4 space-y-3">
                        <div className="flex items-center text-sm text-base-content/70">
                          <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                          {formatDate(ticket.events.date)}
                        </div>
                        <div className="flex items-center text-sm text-base-content/70">
                          <MapPinIcon className="mr-2 h-4 w-4 text-primary" />
                          {ticket.events.location}
                        </div>
                        <div className="flex items-center text-sm text-base-content/70">
                          <UserIcon className="mr-2 h-4 w-4 text-secondary" />
                          {ticket.attendee_name}
                        </div>
                        <div className="flex items-center text-sm text-base-content/70">
                          <EnvelopeIcon className="mr-2 h-4 w-4 text-primary" />
                          {ticket.email}
                        </div>
                        <div className="flex items-center text-sm text-base-content/70">
                          <DocumentTextIcon className="mr-2 h-4 w-4 text-primary" />
                          Purchased: {formatDate(ticket.created_at)}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-base-300 pt-4">
                      <span className="text-lg font-semibold text-primary">
                        {ticket.events ? formatPrice(ticket.events.price) : "N/A"}
                      </span>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleViewQR(ticket)}
                      >
                        <QrCodeIcon className="h-4 w-4" />
                        View QR
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Object.values(groupedTickets).map(({ event, tickets: eventTickets }) => (
              <div
                key={event.id}
                className="card card-border bg-base-100 shadow-md cursor-pointer overflow-hidden"
                onClick={() => handleEventClick(eventTickets)}
              >
                {event.poster_url && (
                  <figure className="relative h-48 w-full">
                    <Image
                      src={event.poster_url}
                      alt={event.title + " poster"}
                      fill
                      className="object-cover"
                    />
                  </figure>
                )}
                <div className="card-body">
                  <div className="mb-4 flex items-start justify-between">
                    <h3 className="card-title line-clamp-2 text-base-content">
                      {event.title}
                    </h3>
                    <span className="badge badge-primary badge-soft">
                      {eventTickets.length} {eventTickets.length === 1 ? 'ticket' : 'tickets'}
                    </span>
                  </div>

                  <div className="mb-4 space-y-3">
                    <div className="flex items-center text-sm text-base-content/70">
                      <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                      {formatDate(event.date)}
                    </div>
                    <div className="flex items-center text-sm text-base-content/70">
                      <MapPinIcon className="mr-2 h-4 w-4 text-primary" />
                      {event.location}
                    </div>
                    <div className="flex items-center text-sm text-base-content/70">
                      <TicketIcon className="mr-2 h-4 w-4 text-secondary" />
                      {formatPrice(event.price)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-base-300 pt-4">
                    <span className="text-lg font-semibold text-primary">
                      {formatPrice(event.price)}
                    </span>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEventClick(eventTickets);
                      }}
                    >
                      <EyeIcon className="h-4 w-4" />
                      View Tickets
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {qrModalOpen && selectedTicket && (
          <div className="modal modal-open">
            <div className="modal-box max-w-sm" role="dialog" aria-labelledby="ticket-qr-title">
              <button
                type="button"
                className="btn btn-sm btn-circle btn-ghost absolute top-2 right-2"
                onClick={() => setQrModalOpen(false)}
                aria-label="Close"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
              <h3 id="ticket-qr-title" className="mb-4 text-center text-xl font-bold text-base-content">
                Your Ticket QR Code
              </h3>
              <div ref={qrRef} className="mb-4 flex justify-center rounded-box bg-base-100 p-4 shadow-md">
                <QRCodeCanvas
                  value={selectedTicket!.qr_code_data || selectedTicket!.id}
                  size={220}
                  bgColor="#ffffff"
                  fgColor="#1a1a1a"
                  level="H"
                  includeMargin={true}
                />
              </div>
              <div className="flex justify-center">
                <button
                  className="btn btn-primary"
                  onClick={handleDownloadQR}
                >
                  Download QR
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}