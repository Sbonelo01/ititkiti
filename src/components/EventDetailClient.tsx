"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import Link from "next/link";
import { User } from "@supabase/supabase-js";
import Image from "next/image";
import { CalendarIcon, MapPinIcon, TicketIcon, ShieldCheckIcon, QrCodeIcon, ArrowTopRightOnSquareIcon, ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import PaystackPaymentButton from "@/components/PaystackButton";
import { CtaLink, CtaButton } from "@/components/ui/CtaButton";
import EventShareBar from "@/components/EventShareBar";
import { buildAppleMapsSearchUrl, buildGoogleMapsSearchUrl } from "@/utils/mapsLinks";
import { computeBuyerServiceFeeZar, formatZar } from "@/constants/pricing";
import { formatEventWhen, isUpcomingListing } from "@/utils/upcomingEvents";
import { buildPaystackReference } from "@/utils/paystackChargeMetadata";
import { ORGANIZER_COPY } from "@/constants/organizerCopy";
import OrganizedBySection from "@/components/OrganizedBySection";
import EventCategoryBadge from "@/components/EventCategoryBadge";
import { selectCatalogRows } from "@/lib/events/catalogEventColumns";
import type { PublicOrganizerCard } from "@/lib/events/publicOrganizer";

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

interface TicketType {
  id: string;
  event_id: string;
  name: string;
  price: number;
  quantity: number;
  available_quantity: number;
  description?: string;
}

interface TicketSelection {
  ticketTypeId: string;
  quantity: number;
}

/** Shown on the post-checkout success screen (after Paystack and API confirm). */
const PURCHASE_SUCCESS_MESSAGE =
  "Thank you for your purchase. Please view your dashboard for your ticket(s)—you'll find your QR codes and details there. We're taking you to your dashboard now.";

type PurchaseErrorState = {
  headline: string;
  text?: string;
  detail?: string;
};

function buildPurchaseFailureState(data: {
  error?: string;
  details?: string;
}): PurchaseErrorState {
  const base = (data.error || "").trim() || "Something went wrong while completing your order.";
  const detail = typeof data.details === "string" && data.details.trim() ? data.details.trim() : undefined;

  if (base.toLowerCase().includes("payment verification failed")) {
    return {
      headline: "Payment could not be confirmed",
      text: "We couldn't verify this payment with the provider. You may not have been charged. Please try again, or use a different payment method.",
    };
  }
  if (base.toLowerCase().includes("not enough tickets")) {
    return {
      headline: "Not enough tickets left",
      text: "These tickets are no longer available in the quantity you selected. If you were charged, please contact support and quote your payment reference so we can help.",
    };
  }
  if (base.toLowerCase().includes("not deployed") || (detail && detail.toLowerCase().includes("finalize_ticket_purchase"))) {
    return {
      headline: "We're finishing setup",
      text: "Your payment may have gone through, but the server could not issue tickets. Please contact support with your Paystack reference—we'll sort it out right away.",
      detail,
    };
  }
  if (base.toLowerCase().includes("atomic purchase")) {
    return {
      headline: "We couldn't add your tickets yet",
      text: "The payment may have been taken. Check your email or bank statement, then open your dashboard. If you don't see tickets, contact support with the payment reference from Paystack.",
      detail,
    };
  }

  return {
    headline: "We couldn't complete your purchase",
    text: base === "Failed to finalize purchase" || !base
      ? "We couldn't issue your tickets after payment. Check your dashboard in a few minutes, or contact support with your payment reference if tickets don't appear."
      : base,
    detail,
  };
}

export default function EventDetailClient({
  eventId,
  initialEvent = null,
  initialTicketTypes = [],
  organizer = null,
  publicContactPhone = null,
}: {
  eventId: string;
  initialEvent?: Event | null;
  initialTicketTypes?: TicketType[];
  organizer?: PublicOrganizerCard | null;
  publicContactPhone?: string | null;
}) {
  const [event, setEvent] = useState<Event | null>(initialEvent);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>(initialTicketTypes);
  const [loading, setLoading] = useState(!initialEvent);
  const [user, setUser] = useState<User | null>(null);
  const [ticketSelections, setTicketSelections] = useState<Record<string, number>>({});
  const [purchaseError, setPurchaseError] = useState<PurchaseErrorState | null>(null);
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);
  const [showPaystack, setShowPaystack] = useState(false);
  const [paystackReference, setPaystackReference] = useState<string>("");
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [locationCopied, setLocationCopied] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const loadEventData = useCallback(async () => {
    try {
      console.log('Loading event details for ID:', eventId);
      
      // Load event
      const { data: eventData, error: eventError } = await selectCatalogRows<Event>((columns) =>
        supabase.from("events").select(columns).eq("id", eventId).single()
      );

      if (eventError) {
        console.error("Error loading event:", eventError.message);
        return;
      }

      console.log('Event details result:', { eventData });

      if (!eventData) {
        console.error('Error loading event: No data returned');
        return;
      }

      setEvent(eventData);

      // Load ticket types
      const { data: ticketTypesData } = await supabase
        .from('ticket_types')
        .select('*')
        .eq('event_id', eventId)
        .order('price', { ascending: true });

      if (ticketTypesData && ticketTypesData.length > 0) {
        setTicketTypes(ticketTypesData);
        // Initialize selections with first ticket type
        const initialSelections: Record<string, number> = {};
        ticketTypesData.forEach((tt) => {
          initialSelections[tt.id] = 0;
        });
        setTicketSelections(initialSelections);
      } else {
        // Fallback: create a default ticket type from event data (for backward compatibility)
        setTicketTypes([{
          id: 'default',
          event_id: eventId,
          name: 'General',
          price: eventData.price,
          quantity: eventData.total_tickets,
          available_quantity: eventData.total_tickets,
        }]);
        setTicketSelections({ 'default': 0 });
      }
    } catch (error) {
      console.error('Error:', error);
    }
  }, [eventId]);

  useEffect(() => {
    const loadEventAndCheckAuth = async () => {
      try {
        await loadEventData();
        
        const { data: { session } } = await supabase.auth.getSession();
        setUser(session?.user as User | null);
        
        setLoading(false);
      } catch (e) {
        console.error('Error:', e);
        setLoading(false);
      }
    };

    loadEventAndCheckAuth();
  }, [eventId, loadEventData]);

  const handleTicketQuantityChange = (ticketTypeId: string, quantity: number) => {
    setTicketSelections((prev) => ({
      ...prev,
      [ticketTypeId]: Math.max(0, quantity),
    }));
  };

  const getTotalQuantity = () => {
    return Object.values(ticketSelections).reduce((sum, qty) => sum + qty, 0);
  };

  const getTotalPrice = () => {
    return ticketTypes.reduce((total, ticketType) => {
      const quantity = ticketSelections[ticketType.id] || 0;
      return total + (ticketType.price * quantity);
    }, 0);
  };

  const getServiceFee = () => {
    return ticketTypes.reduce((total, ticketType) => {
      const quantity = ticketSelections[ticketType.id] || 0;
      return total + computeBuyerServiceFeeZar(ticketType.price) * quantity;
    }, 0);
  };

  const handlePurchase = async () => {
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    const totalQty = getTotalQuantity();
    if (totalQty < 1) {
      setPurchaseError({
        headline: "No tickets selected",
        text: "Please choose at least one ticket to continue.",
      });
      return;
    }

    // Validate quantities don't exceed available
    for (const ticketType of ticketTypes) {
      const selectedQty = ticketSelections[ticketType.id] || 0;
      if (selectedQty > ticketType.available_quantity) {
        setPurchaseError({
          headline: "Not enough tickets in stock",
          text: `For “${ticketType.name}” you can only select up to ${ticketType.available_quantity} ticket(s) right now.`,
        });
        return;
      }
    }

    // Instead of proceeding, trigger Paystack payment
    setPaystackReference(buildPaystackReference(eventId, user.id));
    setShowPaystack(true);
    setPurchaseError(null);
  };

  // Called after successful Paystack payment
  const handlePaystackSuccess = async (reference: string) => {
    setVerifyingPayment(true);
    setShowPaystack(false);
    setPurchaseError(null);
    setPurchaseSuccess(false);
    try {
      // New format uses real ticket_type UUIDs. The UI fallback "default" is not a DB row — use legacy quantity path.
      const totalForPurchase = getTotalQuantity();
      const usesSyntheticDefault =
        ticketTypes.length === 1 && ticketTypes[0].id === "default";
      const ticketSelectionsArray: TicketSelection[] = Object.entries(ticketSelections)
        .filter(([, qty]) => qty > 0)
        .map(([ticketTypeId, quantity]) => ({
          ticketTypeId,
          quantity,
        }));

      const res = await fetch("/api/purchase-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          usesSyntheticDefault
            ? {
                reference,
                eventId,
                quantity: totalForPurchase,
                user: {
                  email: user?.email,
                  name: user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Attendee",
                  userId: user?.id,
                },
              }
            : {
                reference,
                eventId,
                ticketSelections: ticketSelectionsArray,
                user: {
                  email: user?.email,
                  name: user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Attendee",
                  userId: user?.id,
                },
              }
        ),
      });
      const data = await res.json();
      if (data.success) {
        await loadEventData();
        setPurchaseSuccess(true);
        setTimeout(() => {
          router.push('/dashboard');
        }, 3000);
      } else {
        setPurchaseError(buildPurchaseFailureState(data));
      }
    } catch {
      setPurchaseError({
        headline: "We couldn't connect to the server",
        text: "Your payment may still have gone through. Check your dashboard, or try again. If a charge appears but you have no tickets, contact support with your reference.",
      });
    } finally {
      setVerifyingPayment(false);
    }
  };

  const handlePaystackClose = () => {
    setShowPaystack(false);
    setPurchaseError({
      headline: "Payment window closed",
      text: "If you already completed payment, your tickets will show on your dashboard shortly. If not, tap Purchase tickets to try again.",
    });
  };

  const formatDate = (dateString: string) => formatEventWhen(dateString);

  const formatDateCompact = (dateString: string) => formatEventWhen(dateString);

  const copyLocation = async () => {
    if (!event?.location) return;
    try {
      await navigator.clipboard.writeText(event.location);
      setLocationCopied(true);
      window.setTimeout(() => setLocationCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const mapsGoogleUrl = event ? buildGoogleMapsSearchUrl(event.location) : "";
  const mapsAppleUrl = event ? buildAppleMapsSearchUrl(event.location) : "";
  const lowestTicketPrice =
    ticketTypes.length > 0
      ? Math.min(...ticketTypes.map((t) => t.price))
      : event?.price ?? 0;

  const formatPrice = (price: number) => {
    if (price === 0) return "Free";
    return formatZar(price);
  };
  const eventHasEnded = event ? !isUpcomingListing(event.date) : false;

  // Calculate service fee and total
  const totalQuantity = getTotalQuantity();
  const subtotal = getTotalPrice();
  const serviceFee = getServiceFee();
  const totalWithFee = subtotal + serviceFee;

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center">
          <span className="loading loading-spinner loading-xl text-primary mx-auto mb-4" aria-hidden />
          <p className="text-lg text-base-content/70 font-medium">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="card card-border bg-base-100 shadow-md">
            <div className="card-body">
            <div className="text-error text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-base-content mb-4">Event Not Found</h2>
            <p className="text-base-content/70 mb-6">The event you are looking for does not exist.</p>
            <Link
              href="/events"
              className="btn btn-ghost text-primary"
            >
              ← Back to Events
            </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (purchaseSuccess) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center max-w-lg mx-auto px-6">
          <div className="card card-border bg-base-100 shadow-md">
            <div className="card-body">
            <div className="text-success text-5xl mb-4" aria-hidden>✓</div>
            <h2 className="text-2xl font-bold text-base-content mb-4">Purchase complete</h2>
            <p className="text-base-content/80 leading-relaxed mb-2">{PURCHASE_SUCCESS_MESSAGE}</p>
            <p className="text-base-content/60 text-sm mt-4">Event: {event.title}</p>
            <p className="text-base-content/50 text-xs mt-2">Redirecting to your dashboard…</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-base-200 pb-32 lg:pb-0">
      {/* Hero */}
      <div className="relative min-h-[28vh] sm:min-h-[32vh]">
        {event.poster_url ? (
          <div className="absolute inset-0">
            <Image
              src={event.poster_url}
              alt={event.title + ' poster'}
              fill
              className="object-cover"
              priority={true}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-neutral/80 via-neutral/50 to-neutral/30" />
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary" />
        )}
        
        <div className="relative z-10 max-w-3xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-6 sm:pb-8">
          <Link
            href="/events"
            className="btn btn-ghost btn-sm text-white/90 hover:text-white mb-4 touch-target"
          >
            ← Back to events
          </Link>
          
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4 leading-tight">
            {event.title}
          </h1>

          <div className="flex flex-wrap gap-2 sm:gap-3">
            <span className="badge badge-ghost gap-1.5 bg-white/15 text-white border-0 backdrop-blur-sm">
              <CalendarIcon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="sm:hidden">{formatDateCompact(event.date)}</span>
              <span className="hidden sm:inline">{formatDate(event.date)}</span>
            </span>
            <span className="badge badge-ghost gap-1.5 bg-white/15 text-white border-0 backdrop-blur-sm max-w-full">
              <TicketIcon className="h-4 w-4 shrink-0" aria-hidden />
              From {formatPrice(lowestTicketPrice)}
            </span>
            <EventCategoryBadge category={event.category} tone="onPrimary" />
          </div>
        </div>
      </div>

      {user?.id === event.organizer_id && (
        <div className="max-w-3xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-1 mb-4 relative z-20">
          <div className="alert alert-success alert-soft flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-sm">
              You organize this event. {ORGANIZER_COPY.invoice.cardHelper}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard"
                className="btn btn-primary btn-sm"
              >
                Dashboard
              </Link>
              <Link
                href="/dashboard/invoices"
                className="btn btn-outline btn-sm bg-base-100"
              >
                {ORGANIZER_COPY.invoice.listTitle}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Location — easy to find */}
      <section
        id="event-location"
        className="max-w-3xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-3 relative z-20 mb-5 sm:mb-8"
        aria-labelledby="event-location-heading"
      >
        <div className="card card-border bg-base-100 shadow-md">
          <div className="card-body p-4 sm:p-5 gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-primary ring-1 ring-green-200">
              <MapPinIcon className="h-6 w-6" aria-hidden />
            </div>
            <div className="flex-1 min-w-0">
              <p id="event-location-heading" className="text-xs font-semibold uppercase tracking-wide text-secondary mb-0.5">
                Event location
              </p>
              <p className="text-base sm:text-lg font-semibold text-base-content leading-snug break-words">
                {event.location}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <a
              href={mapsGoogleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary flex-1 touch-target"
            >
              <ArrowTopRightOnSquareIcon className="h-4 w-4" aria-hidden />
              Open in Google Maps
            </a>
            <a
              href={mapsAppleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline flex-1 touch-target bg-base-200 sm:hidden"
            >
              Open in Apple Maps
            </a>
            <button
              type="button"
              onClick={copyLocation}
              className="btn btn-outline flex-1 touch-target bg-base-100"
            >
              <ClipboardDocumentIcon className="h-4 w-4" aria-hidden />
              {locationCopied ? "Copied!" : "Copy address"}
            </button>
          </div>
          </div>
        </div>
      </section>

      {organizer || publicContactPhone ? (
        <div className="max-w-3xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5 sm:mb-8">
          <OrganizedBySection organizer={organizer} eventContactPhone={publicContactPhone} />
        </div>
      ) : null}

      {/* Main Content */}
      <div className="max-w-3xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-8">
          {/* Event Details — below tickets on mobile */}
          <div className="lg:col-span-2 space-y-5 order-2 lg:order-1">
            {event.poster_url && (
              <div className="card card-border bg-base-100 shadow-md hidden lg:block overflow-hidden">
                <Image
                  src={event.poster_url}
                  alt={event.title + ' poster'}
                  width={800}
                  height={400}
                  className="w-full h-64 md:h-80 object-cover"
                  priority={true}
                />
              </div>
            )}

            <div className="card card-border bg-base-100 shadow-md">
              <div className="card-body p-5 sm:p-6">
              <h2 className="text-lg font-bold text-base-content mb-3">About this event</h2>
              <p className="text-base-content/70 leading-relaxed text-base">{event.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="card card-border bg-base-100 shadow-sm">
                <div className="card-body p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CalendarIcon className="h-5 w-5 text-primary" aria-hidden />
                  <h3 className="text-sm font-semibold text-base-content">When</h3>
                </div>
                <p className="text-sm text-base-content/70 leading-snug">{formatDateCompact(event.date)}</p>
                </div>
              </div>

              <div className="card card-border bg-base-100 shadow-sm">
                <div className="card-body p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TicketIcon className="h-5 w-5 text-secondary" aria-hidden />
                  <h3 className="text-sm font-semibold text-base-content">Tickets</h3>
                </div>
                <p className="text-sm text-base-content/70">
                  From <span className="font-bold text-primary">{formatPrice(lowestTicketPrice)}</span>
                </p>
                <p className="text-xs text-base-content/60 mt-1">{event.total_tickets} total</p>
                </div>
              </div>
            </div>
          </div>

          {/* Purchase — first in grid on mobile (after location strip) */}
          <div className="lg:col-span-1 order-1 lg:order-2">
            <div className="card card-border bg-base-100 shadow-md lg:sticky lg:top-24">
              <div className="card-body p-5 sm:p-6">
              {eventHasEnded ? (
                <div>
                  <h2 className="text-xl font-bold text-base-content">This event has ended</h2>
                  <p className="mt-2 text-sm text-base-content/70">Tickets are no longer on sale.</p>
                  <CtaLink href="/events" variant="primary" className="mt-4 w-full">
                    Browse upcoming events
                  </CtaLink>
                </div>
              ) : (
              <>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-base-content">Get tickets</h2>
                <p className="text-base-content/60 text-sm mt-1">Instant QR codes after payment</p>
              </div>
              
              {user ? (
                <div className="space-y-5">
                  <ul className="flex flex-wrap gap-2 text-xs text-base-content/70">
                    <li className="badge badge-primary badge-soft gap-1">
                      <QrCodeIcon className="h-3.5 w-3.5" aria-hidden />
                      Instant QR delivery
                    </li>
                    <li className="badge badge-primary badge-soft gap-1">
                      <ShieldCheckIcon className="h-3.5 w-3.5" aria-hidden />
                      Secure Paystack payment
                    </li>
                  </ul>
                  <div>
                    <p className="block text-sm font-semibold text-base-content mb-3">
                      Choose tickets
                    </p>
                    <div className="space-y-3">
                      {ticketTypes.map((ticketType) => (
                        <div
                          key={ticketType.id}
                          className="rounded-box bg-base-200 p-4 border border-base-300"
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                              <h3 className="font-semibold text-base-content">{ticketType.name}</h3>
                              <p className="text-primary font-bold text-lg mt-1">
                                {formatPrice(ticketType.price)}
                              </p>
                              {ticketType.description && (
                                <p className="text-sm text-base-content/70 mt-1">{ticketType.description}</p>
                              )}
                              <p className="text-xs text-base-content/60 mt-1">
                                {ticketType.available_quantity} available
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                handleTicketQuantityChange(
                                  ticketType.id,
                                  (ticketSelections[ticketType.id] || 0) - 1
                                )
                              }
                              disabled={(ticketSelections[ticketType.id] || 0) === 0}
                              className="btn btn-square touch-target"
                              aria-label={`Decrease ${ticketType.name} quantity`}
                            >
                              −
                            </button>
                            <span className="w-12 text-center font-semibold text-base-content text-lg">
                              {ticketSelections[ticketType.id] || 0}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleTicketQuantityChange(
                                  ticketType.id,
                                  (ticketSelections[ticketType.id] || 0) + 1
                                )
                              }
                              disabled={
                                (ticketSelections[ticketType.id] || 0) >= ticketType.available_quantity
                              }
                              className="btn btn-square btn-primary touch-target"
                              aria-label={`Increase ${ticketType.name} quantity`}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {totalQuantity > 0 && (
                    <div className="bg-base-200 rounded-box p-4 space-y-3 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-base-content/70">Subtotal:</span>
                        <span className="font-semibold text-base-content">{formatPrice(subtotal)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-base-content/70">Service fee (buyer-paid):</span>
                        <span className="font-semibold text-base-content">{formatPrice(serviceFee)}</span>
                      </div>
                      <div className="border-t border-base-300 pt-3">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-base-content">Total</span>
                          <span className="text-xl font-bold text-primary">{formatPrice(totalWithFee)}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {purchaseError && (
                    <div className="alert alert-error alert-soft flex-col items-start text-left" role="alert">
                      <p className="font-semibold text-sm">{purchaseError.headline}</p>
                      {purchaseError.text && (
                        <p className="text-sm mt-1 leading-relaxed">{purchaseError.text}</p>
                      )}
                      {purchaseError.detail && (
                        <p className="text-xs mt-2 font-mono break-words">
                          {purchaseError.detail}
                        </p>
                      )}
                    </div>
                  )}

                  <CtaButton
                    onClick={handlePurchase}
                    disabled={eventHasEnded || totalQuantity === 0 || ticketTypes.every(tt => tt.available_quantity === 0)}
                    variant="primary"
                    className="w-full py-4 text-lg font-bold"
                  >
                    {eventHasEnded
                      ? "This event has ended"
                      : ticketTypes.every(tt => tt.available_quantity === 0)
                      ? "Sold out"
                      : totalQuantity === 0
                        ? "Select tickets to continue"
                        : `Pay ${formatPrice(totalWithFee)} — get QR tickets`}
                  </CtaButton>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-box bg-primary/10 p-4 text-left space-y-2.5 border border-primary/20">
                    <p className="font-semibold text-base-content text-sm">Sign in to checkout</p>
                    <ul className="text-sm text-base-content/70 space-y-2">
                      <li className="flex items-start gap-2">
                        <ShieldCheckIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden />
                        Secure checkout with Paystack
                      </li>
                      <li className="flex items-start gap-2">
                        <QrCodeIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden />
                        QR tickets in your dashboard instantly
                      </li>
                      <li className="flex items-start gap-2">
                        <TicketIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden />
                        No printing — paperless entry
                      </li>
                    </ul>
                  </div>
                  <CtaLink
                    href={`/login?redirect=${encodeURIComponent(`/events/${eventId}`)}`}
                    variant="primary"
                    className="w-full py-3.5 text-base font-bold"
                  >
                    Sign in & buy tickets
                  </CtaLink>
                  <p className="text-xs text-base-content/60 text-center">
                    New here?{" "}
                    <Link href={`/login?redirect=${encodeURIComponent(`/events/${eventId}`)}`} className="link link-primary font-medium">
                      Create a free account
                    </Link>
                  </p>
                </div>
              )}
              </>
              )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <section
        className="max-w-3xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8"
        aria-label="Share this event"
      >
        <EventShareBar
          eventId={eventId}
          title={event.title}
          dateLabel={formatDateCompact(event.date)}
          location={event.location}
          priceLabel={`From ${formatPrice(lowestTicketPrice)}`}
        />
      </section>

      {user && totalQuantity > 0 && !showPaystack && !eventHasEnded && (
        <div
          className="lg:hidden fixed left-0 right-0 z-40 border-t border-base-300 bg-base-100/95 backdrop-blur-md px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] mobile-sticky-cta"
          role="region"
          aria-label="Purchase summary"
        >
          <div className="flex items-center gap-3 max-w-lg mx-auto">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-base-content/60">{totalQuantity} ticket{totalQuantity !== 1 ? "s" : ""}</p>
              <p className="text-lg font-bold text-primary truncate">{formatPrice(totalWithFee)}</p>
            </div>
            <CtaButton
              onClick={handlePurchase}
              variant="primary"
              className="shrink-0 px-5 py-3 font-bold"
            >
              Pay now
            </CtaButton>
          </div>
        </div>
      )}
      {!user && !showPaystack && !eventHasEnded && (
        <div
          className="lg:hidden fixed left-0 right-0 z-40 border-t border-base-300 bg-base-100/95 backdrop-blur-md px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] mobile-sticky-cta"
          role="region"
          aria-label="Sign in to purchase"
        >
          <CtaLink
            href={`/login?redirect=${encodeURIComponent(`/events/${eventId}`)}`}
            variant="primary"
            className="w-full py-3.5 text-base font-bold max-w-lg mx-auto"
          >
            Sign in & buy tickets
          </CtaLink>
        </div>
      )}
      {showPaystack && paystackReference && (
        <div className="modal modal-open modal-middle z-50">
          <div className="modal-box relative flex w-full flex-col items-stretch" role="dialog" aria-labelledby="paystack-dialog-title">
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-square absolute top-2 right-2"
              onClick={handlePaystackClose}
              aria-label="Close"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <h3 id="paystack-dialog-title" className="text-xl font-bold mb-6 text-center text-base-content">Complete Payment</h3>
            <PaystackPaymentButton
              email={user?.email || "guest@example.com"}
              amount={Math.round(totalWithFee * 100)} // Paystack expects cents
              reference={paystackReference}
              onSuccess={handlePaystackSuccess}
              onClose={handlePaystackClose}
              metadata={{
                event_id: eventId,
                event_title: event?.title || "Event",
                ticket_selections: Object.entries(ticketSelections)
                  .filter(([, qty]) => qty > 0)
                  .map(([ticketTypeId, qty]) => ({ ticketTypeId, quantity: qty })),
                quantity: totalQuantity,
                ...(user?.id ? { buyer_id: user.id } : {}),
                buyer_name: user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Attendee",
                ...(user?.email ? { email: user.email } : {}),
                custom_fields: [
                  {
                    display_name: "Event ID",
                    variable_name: "event_id",
                    value: eventId,
                  },
                  {
                    display_name: "Event Title",
                    variable_name: "event_title",
                    value: event?.title || "Event",
                  },
                ],
              }}
            />
          </div>
          <button type="button" className="modal-backdrop" aria-label="Close" onClick={handlePaystackClose} />
        </div>
      )}
      {verifyingPayment && (
        <div className="fixed left-0 right-0 z-40 bg-base-100/95 border-t border-base-300 shadow-lg py-4 px-4 text-center mobile-sticky-cta lg:bottom-0" role="status" aria-live="polite">
          <p className="text-secondary font-medium">Confirming your payment and issuing your tickets…</p>
          <p className="text-base-content/70 text-sm mt-1">This usually takes a few seconds.</p>
        </div>
      )}
    </div>
  );
}