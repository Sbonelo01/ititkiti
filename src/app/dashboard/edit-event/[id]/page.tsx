"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import { getProductRole } from "@/utils/roles";
import { isSuperAdminUser } from "@/utils/superAdmin";
import { User } from "@supabase/supabase-js";
import { 
  CalendarIcon, 
  ArrowLeftIcon,
  PencilIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  ClockIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  DocumentTextIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';
import DoorTeamSection from "@/components/DoorTeamSection";
import EditEventSectionNav from "@/components/EditEventSectionNav";
import EventListingFields from "@/components/EventListingFields";
import { isEventCategory } from "@/constants/eventCategories";
import { selectCatalogRows } from "@/lib/events/catalogEventColumns";
import { formatSouthAfricanPhone, normalizeSouthAfricanPhone } from "@/lib/events/contactPhone";
import {
  parseNumericFieldValue,
  parsePositiveIntFieldValue,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
} from "@/utils/numericFieldInput";

interface EventFormData {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  priceInput: string;
  totalTicketsInput: string;
  category: string;
  organizerContactPhone: string;
  showContactPhone: boolean;
}

export default function EditEvent() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [listingNotice, setListingNotice] = useState<string | null>(null);
  const [eventNotFound, setEventNotFound] = useState(false);
  const [doorCount, setDoorCount] = useState(0);
  const [activeSection, setActiveSection] = useState<"details" | "door">("details");
  const [ownsEvent, setOwnsEvent] = useState(false);
  const router = useRouter();
  const params = useParams();
  const eventId = params.id as string;

  const [formData, setFormData] = useState<EventFormData>({
    title: "",
    description: "",
    date: "",
    time: "",
    location: "",
    priceInput: "",
    totalTicketsInput: "",
    category: "",
    organizerContactPhone: "",
    showContactPhone: false,
  });

  const loadEventData = useCallback(async (currentUser: User) => {
    try {
      console.log('Loading event data for event ID:', eventId, 'and user ID:', currentUser.id);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setEventNotFound(true);
        return;
      }

      const { data: event, error: loadError } = await selectCatalogRows<{
        id: string;
        title: string;
        description: string;
        date: string;
        location: string;
        price: number;
        total_tickets: number;
        organizer_id: string;
        category?: string | null;
      }>((columns) =>
        supabase.from("events").select(columns).eq("id", eventId).maybeSingle()
      );

      if (loadError || !event?.date) {
        console.error("Event not found or not editable", loadError?.message);
        setEventNotFound(true);
        return;
      }

      const owns = event.organizer_id === currentUser.id;
      if (!owns && !isSuperAdminUser(currentUser)) {
        console.error("User does not own this event");
        setOwnsEvent(false);
        setEventNotFound(true);
        return;
      }
      setOwnsEvent(owns);

      let category = event.category ?? null;
      let storedPhone = "";
      let showContactPhone = false;
      if (owns) {
        const response = await fetch(`/api/events/${eventId}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const payload = (await response.json().catch(() => null)) as {
          event?: {
            category?: string | null;
            organizer_contact_phone?: string | null;
            show_contact_phone?: boolean;
          };
        } | null;
        if (response.ok && payload?.event) {
          category = payload.event.category ?? category;
          storedPhone = payload.event.organizer_contact_phone ?? "";
          showContactPhone = payload.event.show_contact_phone === true;
        }
      }

      const eventDate = new Date(event.date);
      const dateString = eventDate.toISOString().split('T')[0];
      const timeString = eventDate.toTimeString().split(' ')[0].substring(0, 5);

      setFormData({
        title: event.title ?? "",
        description: event.description ?? "",
        date: dateString,
        time: timeString,
        location: event.location ?? "",
        priceInput: String(event.price ?? 0),
        totalTicketsInput: String(event.total_tickets ?? 0),
        category: isEventCategory(category) ? category : "",
        organizerContactPhone: storedPhone ? formatSouthAfricanPhone(storedPhone) : "",
        showContactPhone,
      });

    } catch (error) {
      console.error('Error:', error);
      setEventNotFound(true);
    }
  }, [eventId]);

  useEffect(() => {
    const checkAuthAndLoadEvent = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/login');
        return;
      }

      if (getProductRole(session.user) !== "organizer" && !isSuperAdminUser(session.user)) {
        router.push('/dashboard');
        return;
      }

      setUser(session.user);
      await loadEventData(session.user);
      setLoading(false);
    };

    checkAuthAndLoadEvent();
  }, [router, eventId, loadEventData]);

  useEffect(() => {
    const readHash = () => {
      setActiveSection(window.location.hash === "#door-team" ? "door" : "details");
    };
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePriceInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      priceInput: sanitizeDecimalInput(e.target.value),
    }));
  };

  const handleTotalTicketsInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      totalTicketsInput: sanitizeIntegerInput(e.target.value),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    if (!formData.title || !formData.description || !formData.date || !formData.time || !formData.location) {
      setError("Please fill in all required fields");
      setSubmitting(false);
      return;
    }

    const price = parseNumericFieldValue(formData.priceInput);
    const totalTickets = parsePositiveIntFieldValue(formData.totalTicketsInput);
    if (price < 0 || totalTickets <= 0) {
      setError("Please enter valid ticket price and quantity");
      setSubmitting(false);
      return;
    }

    const phoneRaw = formData.organizerContactPhone.trim();
    let organizerContactPhone: string | null = null;
    if (phoneRaw) {
      organizerContactPhone = normalizeSouthAfricanPhone(phoneRaw);
      if (!organizerContactPhone) {
        setError("Enter a South African contact number, like 082 123 4567 or +27 82 123 4567");
        setSubmitting(false);
        return;
      }
    }
    if (formData.category && !isEventCategory(formData.category)) {
      setError("Choose a valid category");
      setSubmitting(false);
      return;
    }
    if (formData.showContactPhone && !organizerContactPhone) {
      setError("Add a contact number before showing it on the event page");
      setSubmitting(false);
      return;
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("You need to be signed in to update this event");
      }

      const listingResponse = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: isEventCategory(formData.category) ? formData.category : null,
          organizer_contact_phone: organizerContactPhone,
          show_contact_phone: formData.showContactPhone,
        }),
      });
      const listingPayload = (await listingResponse.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (listingResponse.status === 503) {
        setListingNotice(
          listingPayload?.error ||
            "Category and contact number are not saved yet. Apply the database update, then edit the event again."
        );
      } else if (!listingResponse.ok) {
        throw new Error(listingPayload?.error || "Failed to update category and contact number");
      } else {
        setListingNotice(null);
      }

      const eventDateTime = new Date(`${formData.date}T${formData.time}`).toISOString();

      const eventData = {
        title: formData.title,
        description: formData.description,
        date: eventDateTime,
        location: formData.location,
        price,
        total_tickets: totalTickets,
      };

      console.log('Updating event with data:', eventData);
      console.log('Event ID:', eventId, 'User ID:', user?.id);

      const { data, error } = await supabase
        .from('events')
        .update(eventData)
        .eq('id', eventId)
        .eq('organizer_id', user?.id)
        .select('id');

      console.log('Update result:', { data, error });

      if (error) {
        console.error('Supabase update error:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        console.error('No rows were updated');
        throw new Error('No rows were updated. Check if you have permission to edit this event.');
      }

      console.log('Event updated successfully!', data);
      setSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);

    } catch (err: unknown) {
      console.error('Error updating event:', err);
      setError(err instanceof Error ? err.message : 'Failed to update event');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-base-200">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary" aria-hidden />
          <p className="mt-4 text-lg font-medium text-base-content/70">Loading event...</p>
        </div>
      </div>
    );
  }

  if (eventNotFound) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-base-200">
        <div className="text-center">
          <div className="card card-border bg-base-100 shadow-md mx-auto max-w-md">
            <div className="card-body items-center text-center">
              <XCircleIcon className="h-16 w-16 text-error" />
              <h2 className="text-2xl font-bold text-base-content">Event Not Found</h2>
              <p className="!grow-0 text-base-content/70">
                The event you&apos;re looking for doesn&apos;t exist or you don&apos;t have permission to edit it.
              </p>
              <button
                onClick={() => router.push('/dashboard')}
                className="btn btn-primary"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-base-200">
        <div className="text-center">
          <div className="card card-border bg-base-100 shadow-md mx-auto max-w-md">
            <div className="card-body items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <CheckCircleIcon className="h-10 w-10 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-base-content">Event Updated Successfully!</h2>
              <p className="!grow-0 text-base-content/70">Your event has been updated and is now live.</p>
              {listingNotice ? (
                <p className="!grow-0 text-sm text-warning">{listingNotice}</p>
              ) : null}
              <div className="animate-pulse">
                <p className="text-sm text-base-content/70">Redirecting to dashboard...</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-base-200">
      <section className="relative overflow-hidden bg-primary py-12 text-primary-content">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/dashboard')}
                className="btn btn-ghost text-primary-content"
              >
                <ArrowLeftIcon className="h-5 w-5" />
                Back to Dashboard
              </button>
            </div>
            <div className="flex items-center gap-3">
              <SparklesIcon className="h-8 w-8 text-warning" />
              <span className="badge badge-outline border-primary-content/40 text-primary-content">
                Edit Event
              </span>
            </div>
          </div>

          <div className="mt-8 text-center">
            <h1 className="mb-4 text-5xl font-bold leading-tight text-primary-content md:text-6xl">
              Update Your
              <span className="block">Event Details</span>
            </h1>
            <p className="mx-auto max-w-2xl text-xl text-primary-content/80">
              Make changes to your event and keep your attendees informed with the latest updates.
            </p>
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <EditEventSectionNav active={activeSection} doorCount={doorCount} />
          <div id="event-details" className="card card-border scroll-mt-24 bg-base-100 shadow-md">
            <div className="bg-primary px-8 py-6 text-primary-content">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-box bg-primary-content/20">
                  <PencilIcon className="h-6 w-6 text-primary-content" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Event Information</h2>
                  <p className="text-sm text-primary-content/80">Update your event details below</p>
                </div>
              </div>
            </div>

            <div className="card-body p-8">
              <form onSubmit={handleSubmit} className="space-y-8">
                <fieldset className="fieldset">
                  <label htmlFor="title" className="label text-base">
                    <DocumentTextIcon className="h-5 w-5 text-primary" />
                    Event Title *
                  </label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className="input w-full"
                    placeholder="Enter your event title"
                    required
                  />
                </fieldset>

                <fieldset className="fieldset">
                  <label htmlFor="description" className="label text-base">
                    <DocumentTextIcon className="h-5 w-5 text-primary" />
                    Event Description *
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={4}
                    className="textarea w-full resize-none"
                    placeholder="Describe your event in detail..."
                    required
                  />
                </fieldset>

                <EventListingFields
                  category={formData.category}
                  contactPhone={formData.organizerContactPhone}
                  showContactPhone={formData.showContactPhone}
                  categoryRequired={false}
                  phoneRequired={false}
                  onCategoryChange={(category) =>
                    setFormData((prev) => ({ ...prev, category }))
                  }
                  onContactPhoneChange={(organizerContactPhone) =>
                    setFormData((prev) => ({ ...prev, organizerContactPhone }))
                  }
                  onShowContactPhoneChange={(showContactPhone) =>
                    setFormData((prev) => ({ ...prev, showContactPhone }))
                  }
                />

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <fieldset className="fieldset">
                    <label htmlFor="date" className="label text-base">
                      <CalendarIcon className="h-5 w-5 text-primary" />
                      Event Date *
                    </label>
                    <input
                      type="date"
                      id="date"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      className="input w-full"
                      required
                    />
                  </fieldset>
                  <fieldset className="fieldset">
                    <label htmlFor="time" className="label text-base">
                      <ClockIcon className="h-5 w-5 text-primary" />
                      Event Time *
                    </label>
                    <input
                      type="time"
                      id="time"
                      name="time"
                      value={formData.time}
                      onChange={handleInputChange}
                      className="input w-full"
                      required
                    />
                  </fieldset>
                </div>

                <fieldset className="fieldset">
                  <label htmlFor="location" className="label text-base">
                    <MapPinIcon className="h-5 w-5 text-primary" />
                    Venue/Location *
                  </label>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    className="input w-full"
                    placeholder="Enter venue or location"
                    required
                  />
                </fieldset>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <fieldset className="fieldset">
                    <label htmlFor="price" className="label text-base">
                      <CurrencyDollarIcon className="h-5 w-5 text-primary" />
                      Ticket Price (R) *
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      id="price"
                      name="price"
                      value={formData.priceInput}
                      onChange={handlePriceInputChange}
                      className="input w-full"
                      placeholder="0 for free"
                      required
                    />
                  </fieldset>
                  <fieldset className="fieldset">
                    <label htmlFor="total_tickets" className="label text-base">
                      <UserGroupIcon className="h-5 w-5 text-primary" />
                      Total Tickets *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      id="total_tickets"
                      name="total_tickets"
                      value={formData.totalTicketsInput}
                      onChange={handleTotalTicketsInputChange}
                      className="input w-full"
                      placeholder="100"
                      required
                    />
                  </fieldset>
                </div>

                {error && (
                  <div className="alert alert-soft alert-error">
                    <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />
                    <span className="font-medium">{error}</span>
                  </div>
                )}

                {!ownsEvent && (
                  <p className="text-sm text-base-content/70">
                    You can manage scanner access for this event. Event details stay with the owner.
                  </p>
                )}
                <div className="flex flex-col gap-4 border-t border-base-300 pt-6 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => router.push('/dashboard')}
                    className="btn btn-ghost btn-pill flex-1"
                  >
                    <XCircleIcon className="h-5 w-5" />
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !ownsEvent}
                    className="btn btn-primary btn-pill flex-1"
                  >
                    {submitting ? (
                      <>
                        <span className="loading loading-spinner loading-sm" aria-hidden />
                        Updating Event...
                      </>
                    ) : (
                      <>
                        <CheckCircleIcon className="h-5 w-5" />
                        Update Event
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {!eventNotFound && user && (
            <DoorTeamSection eventId={eventId} onCountChange={setDoorCount} />
          )}
        </div>
      </section>
    </div>
  );
}