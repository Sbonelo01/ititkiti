"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import { getProductRole } from "@/utils/roles";
import {
  parseNumericFieldValue,
  parsePositiveIntFieldValue,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
} from "@/utils/numericFieldInput";
import { User } from "@supabase/supabase-js";
import Image from "next/image";
import OrganizerAppPromo from "@/components/OrganizerAppPromo";
import OrganizerSellGate from "@/components/OrganizerSellGate";
import EventCreatedOnboarding from "@/components/EventCreatedOnboarding";
import { CtaButton } from "@/components/ui/CtaButton";
import EventListingFields from "@/components/EventListingFields";
import { isEventCategory } from "@/constants/eventCategories";
import { normalizeSouthAfricanPhone } from "@/lib/events/contactPhone";
import { 
  CalendarIcon,
  ArrowLeftIcon,
  PlusIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  MapPinIcon,
  CloudArrowUpIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';

interface TicketType {
  id: string;
  name: string;
  priceInput: string;
  quantityInput: string;
  description?: string;
}

interface EventFormData {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category: string;
  organizer_contact_phone: string;
  show_contact_phone: boolean;
  poster_url?: string;
  ticket_types: TicketType[];
}

export default function CreateEvent() {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [createdEventId, setCreatedEventId] = useState<string | null>(null);
  const [welcomeEmail, setWelcomeEmail] = useState<{ sent: boolean; reason?: string } | null>(
    null
  );
  const router = useRouter();

  const [formData, setFormData] = useState<EventFormData>({
    title: "",
    description: "",
    date: "",
    time: "",
    location: "",
    category: "",
    organizer_contact_phone: "",
    show_contact_phone: false,
    ticket_types: [
      {
        id: `ticket-${Date.now()}`,
        name: "General",
        priceInput: "",
        quantityInput: "",
        description: "",
      },
    ],
  });

  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login?redirect=/dashboard/create-event");
        return;
      }

      const role = getProductRole(session.user);
      setUser(session.user);
      setUserRole(role);
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  const handleOrganizerUpgrade = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      setUser(session.user);
      setUserRole(getProductRole(session.user));
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTicketTypeChange = (
    ticketId: string,
    field: keyof TicketType,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      ticket_types: prev.ticket_types.map((ticket) =>
        ticket.id === ticketId
          ? { ...ticket, [field]: value }
          : ticket
      ),
    }));
  };

  const addTicketType = () => {
    setFormData((prev) => ({
      ...prev,
      ticket_types: [
        ...prev.ticket_types,
        {
          id: `ticket-${Date.now()}-${Math.random()}`,
          name: "",
          priceInput: "",
          quantityInput: "",
          description: "",
        },
      ],
    }));
  };

  const removeTicketType = (ticketId: string) => {
    setFormData((prev) => ({
      ...prev,
      ticket_types: prev.ticket_types.filter((ticket) => ticket.id !== ticketId),
    }));
  };

  const handlePosterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPosterFile(file);
    if (file) {
      setPosterPreview(URL.createObjectURL(file));
    } else {
      setPosterPreview(null);
    }
  };

  const handlePosterUpload = async (file: File) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const { error } = await supabase.storage
      .from("event-posters")
      .upload(fileName, file);
    if (error) {
      console.error("Poster upload error:", error);
      throw error;
    }
    const { data: publicUrlData } = supabase.storage
      .from("event-posters")
      .getPublicUrl(fileName);
    if (!publicUrlData) {
      console.error("Get public URL error: No data returned");
      throw new Error("Failed to get public URL");
    }
    return publicUrlData.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    if (
      !formData.title ||
      !formData.description ||
      !formData.date ||
      !formData.time ||
      !formData.location ||
      !formData.category ||
      !formData.organizer_contact_phone.trim() ||
      !posterFile
    ) {
      setError("Please fill in all required fields including the event poster");
      setSubmitting(false);
      return;
    }

    if (!isEventCategory(formData.category)) {
      setError("Choose a category");
      setSubmitting(false);
      return;
    }

    const contactPhone = normalizeSouthAfricanPhone(formData.organizer_contact_phone);
    if (!contactPhone) {
      setError("Enter a South African contact number, like 082 123 4567 or +27 82 123 4567");
      setSubmitting(false);
      return;
    }

    if (formData.ticket_types.length === 0) {
      setError("Please add at least one ticket type");
      setSubmitting(false);
      return;
    }

    // Validate ticket types
    for (const ticketType of formData.ticket_types) {
      if (!ticketType.name || ticketType.name.trim() === "") {
        setError("Please provide a name for all ticket types");
        setSubmitting(false);
        return;
      }
      const price = parseNumericFieldValue(ticketType.priceInput);
      const quantity = parsePositiveIntFieldValue(ticketType.quantityInput);
      if (price < 0) {
        setError("Ticket prices cannot be negative");
        setSubmitting(false);
        return;
      }
      if (quantity <= 0) {
        setError("Each ticket type must have at least 1 ticket available");
        setSubmitting(false);
        return;
      }
    }

    try {
      const eventDateTime = new Date(
        `${formData.date}T${formData.time}`
      ).toISOString();
      let posterUrl = formData.poster_url || null;
      if (posterFile) {
        try {
          posterUrl = await handlePosterUpload(posterFile);
        } catch (uploadError) {
          console.error("Poster upload failed:", uploadError);
          setError(
            "Poster upload failed: " +
              (uploadError instanceof Error
                ? uploadError.message
                : String(uploadError))
          );
          setSubmitting(false);
          return;
        }
      }
      if (!posterUrl) {
        setError("Please upload an event poster");
        setSubmitting(false);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("You need to be signed in to list an event");
      }

      const response = await fetch("/api/events", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          description: formData.description.trim(),
          date: eventDateTime,
          location: formData.location.trim(),
          poster_url: posterUrl,
          category: formData.category,
          organizer_contact_phone: contactPhone,
          show_contact_phone: formData.show_contact_phone,
          ticket_types: formData.ticket_types.map((ticketType) => ({
            name: ticketType.name.trim(),
            price: parseNumericFieldValue(ticketType.priceInput),
            quantity: parsePositiveIntFieldValue(ticketType.quantityInput),
            description: ticketType.description?.trim() || null,
          })),
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        event?: { id?: string };
        welcomeEmail?: { sent: boolean; reason?: string };
      } | null;

      if (!response.ok || !payload?.event?.id) {
        throw new Error(payload?.error || "Failed to create event");
      }

      setCreatedEventId(payload.event.id);
      setWelcomeEmail(payload.welcomeEmail ?? null);
      setSuccess(true);
    } catch (err: unknown) {
      console.error("Error creating event:", err);
      setError(err instanceof Error ? err.message : "Failed to create event");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-base-200">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary" aria-hidden />
          <p className="mt-4 text-lg font-medium text-base-content/70">Loading...</p>
        </div>
      </div>
    );
  }

  if (user && userRole !== "organizer") {
    return <OrganizerSellGate user={user} onUpgraded={handleOrganizerUpgrade} />;
  }

  if (!user) {
    return null;
  }

  if (success && createdEventId) {
    return (
      <EventCreatedOnboarding
        eventId={createdEventId}
        eventTitle={formData.title}
        welcomeEmail={welcomeEmail}
        onGoToDashboard={() => router.push("/dashboard")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-base-200 pb-32 md:pb-0">
      <section className="relative overflow-hidden bg-primary py-6 text-primary-content sm:py-10">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 h-32 w-32 animate-bounce rounded-full bg-primary-content"></div>
          <div className="absolute top-20 right-20 h-24 w-24 animate-pulse rounded-full bg-primary-content"></div>
          <div className="absolute bottom-10 left-1/4 h-20 w-20 animate-spin rounded-full bg-primary-content"></div>
          <div className="absolute bottom-20 right-1/3 h-28 w-28 animate-bounce rounded-full bg-primary-content"></div>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="btn btn-ghost touch-target self-start text-primary-content"
            >
              <ArrowLeftIcon className="h-5 w-5" aria-hidden />
              Back
            </button>
            <span className="badge badge-outline self-start border-primary-content/40 text-primary-content sm:self-auto">
              List your event
            </span>
          </div>

          <div className="mt-5 text-center sm:mt-6">
            <h1 className="mb-2 text-2xl font-bold leading-tight text-primary-content sm:mb-3 sm:text-4xl md:text-5xl">
              List your event
            </h1>
            <p className="mx-auto max-w-xl text-sm text-primary-content/80 sm:text-lg">
              Four quick steps — then you&apos;re live and selling paperless tickets.
            </p>
          </div>
        </div>
      </section>

      <section className="pt-6 pb-4 sm:pt-8">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <ul className="steps steps-horizontal mb-6 w-full text-xs sm:text-sm">
            {["Details", "When & where", "Tickets", "Poster"].map((step) => (
              <li key={step} className="step step-primary">
                {step}
              </li>
            ))}
          </ul>

          <div className="card card-border bg-base-100 shadow-md">
            <div className="bg-primary px-5 py-5 text-primary-content sm:px-8 sm:py-6">
              <h2 className="text-xl font-bold sm:text-2xl">Event details</h2>
              <p className="mt-1 text-sm text-primary-content/80">Everything buyers need — takes about 5 minutes</p>
            </div>

            <div className="card-body p-5 sm:p-8">
              <form id="create-event-form" onSubmit={handleSubmit} className="space-y-10">
                {error && (
                  <div className="alert alert-soft alert-error" role="alert">
                    <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />
                    <span className="text-sm font-medium">{error}</span>
                  </div>
                )}

                <fieldset className="fieldset text-base" aria-labelledby="create-event-basics">
                  <legend className="fieldset-legend border-b border-base-300 pb-3 text-base" id="create-event-basics">
                    1. Tell people what it is
                  </legend>
                  <div className="text-sm text-base-content/70">Name and description shown on your event page</div>

                  <div>
                    <label htmlFor="title" className="label">
                      Event title <span className="text-error">*</span>
                    </label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      className="input w-full"
                      placeholder="e.g. Summer Jazz Night"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="label">
                      Description <span className="text-error">*</span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={4}
                      className="textarea w-full resize-none"
                      placeholder="What's happening? Who's performing? What should guests bring?"
                      required
                    />
                  </div>

                  <EventListingFields
                    category={formData.category}
                    contactPhone={formData.organizer_contact_phone}
                    showContactPhone={formData.show_contact_phone}
                    categoryRequired
                    phoneRequired
                    onCategoryChange={(category) =>
                      setFormData((prev) => ({ ...prev, category }))
                    }
                    onContactPhoneChange={(organizer_contact_phone) =>
                      setFormData((prev) => ({ ...prev, organizer_contact_phone }))
                    }
                    onShowContactPhoneChange={(show_contact_phone) =>
                      setFormData((prev) => ({ ...prev, show_contact_phone }))
                    }
                  />
                </fieldset>

                <fieldset className="fieldset text-base" aria-labelledby="create-event-when-where">
                  <legend className="fieldset-legend border-b border-base-300 pb-3 text-base" id="create-event-when-where">
                    2. When & where
                  </legend>
                  <div className="text-sm text-base-content/70">Help ticket buyers plan their trip</div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                    <div>
                      <label htmlFor="date" className="label">
                        <CalendarIcon className="h-4 w-4 text-primary" aria-hidden />
                        Date <span className="text-error">*</span>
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
                    </div>
                    <div>
                      <label htmlFor="time" className="label">
                        <ClockIcon className="h-4 w-4 text-primary" aria-hidden />
                        Start time <span className="text-error">*</span>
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
                    </div>
                  </div>

                  <div>
                    <label htmlFor="location" className="label">
                      <MapPinIcon className="h-4 w-4 text-primary" aria-hidden />
                      Venue address <span className="text-error">*</span>
                    </label>
                    <input
                      type="text"
                      id="location"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      className="input w-full"
                      placeholder="Venue name, street, city — e.g. Ticketpro Dome, Johannesburg"
                      required
                    />
                    <p className="fieldset-label">
                      Use a full address so buyers can open directions in Google Maps.
                    </p>
                  </div>
                </fieldset>

                <fieldset className="fieldset text-base" aria-labelledby="create-event-tickets">
                  <legend className="fieldset-legend w-full border-b border-base-300 pb-3 text-base" id="create-event-tickets">
                    <span>3. Ticket types & pricing</span>
                    <button
                      type="button"
                      onClick={addTicketType}
                      className="btn btn-primary btn-sm touch-target shrink-0"
                    >
                      <PlusIcon className="h-4 w-4" aria-hidden />
                      Add type
                    </button>
                  </legend>
                  <div className="text-sm text-base-content/70">Add General, VIP, Early bird, etc.</div>

                  <div className="space-y-4">
                    {formData.ticket_types.map((ticketType, index) => (
                      <div
                        key={ticketType.id}
                        className="card card-border bg-base-200"
                      >
                        <div className="card-body">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-semibold text-base-content">
                              Ticket {index + 1}
                            </h4>
                            {formData.ticket_types.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeTicketType(ticketType.id)}
                                className="btn btn-ghost btn-sm btn-square text-error touch-target"
                                aria-label={`Remove ticket type ${index + 1}`}
                              >
                                <TrashIcon className="h-5 w-5" />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label className="label">Name *</label>
                              <input
                                type="text"
                                value={ticketType.name}
                                onChange={(e) =>
                                  handleTicketTypeChange(ticketType.id, "name", e.target.value)
                                }
                                className="input w-full"
                                placeholder="General admission"
                                required
                              />
                            </div>
                            <div>
                              <label className="label">Price (R) *</label>
                              <input
                                type="text"
                                inputMode="decimal"
                                autoComplete="off"
                                value={ticketType.priceInput}
                                onChange={(e) =>
                                  handleTicketTypeChange(
                                    ticketType.id,
                                    "priceInput",
                                    sanitizeDecimalInput(e.target.value)
                                  )
                                }
                                className="input w-full"
                                placeholder="0 for free"
                                required
                              />
                            </div>
                            <div>
                              <label className="label">Quantity *</label>
                              <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                value={ticketType.quantityInput}
                                onChange={(e) =>
                                  handleTicketTypeChange(
                                    ticketType.id,
                                    "quantityInput",
                                    sanitizeIntegerInput(e.target.value)
                                  )
                                }
                                className="input w-full"
                                placeholder="100"
                                required
                              />
                            </div>
                            <div>
                              <label className="label">Note (optional)</label>
                              <input
                                type="text"
                                value={ticketType.description || ""}
                                onChange={(e) =>
                                  handleTicketTypeChange(
                                    ticketType.id,
                                    "description",
                                    e.target.value
                                  )
                                }
                                className="input w-full"
                                placeholder="Includes merch, etc."
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="fieldset text-base" aria-labelledby="create-event-poster">
                  <legend className="fieldset-legend border-b border-base-300 pb-3 text-base" id="create-event-poster">
                    4. Event poster
                  </legend>
                  <div className="text-sm text-base-content/70">Square or landscape image works best</div>

                  <div className="card card-border bg-base-200 text-center">
                    <div className="card-body items-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                        <CloudArrowUpIcon className="h-7 w-7 text-primary" aria-hidden />
                      </div>
                      <label htmlFor="poster-upload" className="label cursor-pointer font-semibold text-base-content">
                        {posterFile ? posterFile.name : "Tap to upload poster"}
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePosterChange}
                        required
                        className="file-input w-full"
                        id="poster-upload"
                      />
                      <p className="fieldset-label !grow-0">PNG or JPG, max ~5 MB</p>
                    </div>
                  </div>
                  {posterPreview && (
                    <div className="overflow-hidden rounded-box border border-base-300">
                      <Image
                        src={posterPreview}
                        alt="Poster preview"
                        width={500}
                        height={300}
                        className="h-auto max-h-64 w-full object-cover"
                      />
                    </div>
                  )}
                </fieldset>

                <div className="hidden justify-center border-t border-base-300 pt-2 md:flex">
                  <CtaButton
                    type="submit"
                    disabled={submitting}
                    variant="primary"
                    className="px-10 py-4 text-lg font-bold gap-3"
                  >
                    {submitting ? (
                      <>
                        <span className="loading loading-spinner loading-sm" aria-hidden />
                        Publishing…
                      </>
                    ) : (
                      <>
                        <PlusIcon className="h-5 w-5" aria-hidden />
                        Publish event & start selling
                      </>
                    )}
                  </CtaButton>
                </div>
              </form>
            </div>
          </div>

          <div className="mt-8 mb-4">
            <OrganizerAppPromo variant="banner" />
          </div>
        </div>
      </section>

      <div className="mobile-sticky-cta fixed left-0 right-0 z-40 border-t border-base-300 bg-base-100/95 px-4 py-3 shadow-md backdrop-blur-md md:hidden">
        <CtaButton
          type="submit"
          form="create-event-form"
          disabled={submitting}
          variant="primary"
          className="w-full py-3.5 text-base font-bold max-w-lg mx-auto"
        >
          {submitting ? "Publishing…" : "Publish event & start selling"}
        </CtaButton>
      </div>
    </div>
  );
}