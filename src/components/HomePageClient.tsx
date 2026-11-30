"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckIcon } from "@heroicons/react/24/outline";
import { supabase } from "@/utils/supabaseClient";
import { HomePageSkeleton } from "@/components/AppLoadingSkeleton";
import { LandingLink } from "@/components/landing/LandingLink";
import PricingSection from "@/components/landing/PricingSection";
import ScannerAppLink from "@/components/ScannerAppLink";
import { ORGANIZER_APP, SCANNER_APP_URL, scannerAppHost } from "@/constants/branding";
import { GET_TICKETS_LABEL, SELL_PATH } from "@/constants/landing";
import { formatEventWhen, selectUpcomingEvents } from "@/utils/upcomingEvents";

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
}

function formatPrice(price: number): string {
  if (price === 0) return "Free";
  return `R${price.toFixed(2)}`;
}

const STEPS = [
  {
    title: "Create an organizer account",
    body: "Sign up, then continue into listing your event.",
  },
  {
    title: "List your event free",
    body: "Add ticket types, prices and quantities from one dashboard.",
  },
  {
    title: "Guests get instant QR tickets",
    body: "After payment, tickets land in their dashboard — no printing, no post.",
  },
  {
    title: "Scan and settle",
    body: "Check in at scan.tikiti.fun in any phone or tablet browser. After the event starts, generate a settlement invoice. You receive 100% of ticket face value.",
  },
] as const;

export default function HomePageClient({ initialEvents = [] }: { initialEvents?: Event[] }) {
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const [loading, setLoading] = useState(initialEvents.length === 0);
  const [showFadeFallback, setShowFadeFallback] = useState(false);

  useEffect(() => {
    const supportsMask =
      CSS.supports("mask-composite", "intersect") ||
      CSS.supports("-webkit-mask-composite", "source-in");
    setShowFadeFallback(!supportsMask);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchEvents = async () => {
      try {
        const { data, error } = await supabase
          .from("events")
          .select("*")
          .order("created_at", { ascending: false });
        if (error || cancelled) return;
        setEvents(data || []);
      } catch (error) {
        console.error("Error fetching events:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchEvents();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <HomePageSkeleton />;
  }

  const upcoming = selectUpcomingEvents(events);

  return (
    <div className="bg-base-200 text-base-content">
      <section className="py-8 sm:py-14">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          <div>
            <p className="badge badge-primary badge-soft font-bold uppercase tracking-wide">
              Paperless ticketing · South Africa
            </p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-base-content sm:text-5xl lg:text-6xl">
              You keep 100% of the ticket price.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-base-content/70">
              List your event free on Tikiti. Buyers pay a small platform fee at checkout — nothing is
              deducted from your ticket price. Guests get instant QR tickets. You scan at the door in
              the browser, no app download.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <LandingLink href={SELL_PATH} className="w-full sm:w-auto">
                Start selling — it&apos;s free to list
              </LandingLink>
              <LandingLink href="#upcoming" variant="secondary" className="w-full sm:w-auto">
                Browse events
              </LandingLink>
            </div>
            <ul className="mt-5 flex flex-wrap gap-2 text-sm font-semibold">
              <li className="badge badge-outline">Free to list</li>
              <li className="badge badge-outline">You keep 100% face value</li>
              <li className="badge badge-outline">Free web scanner</li>
            </ul>
            <p className="mt-4 text-sm text-base-content/70">
              Looking for tickets?{" "}
              <Link href="#upcoming" className="link link-hover link-primary font-bold">
                Find events near you
              </Link>{" "}
              — pay securely and get a QR ticket on your phone.
            </p>
          </div>

          <figure className="relative -mx-4 sm:mx-auto sm:max-w-xl lg:mx-0 lg:max-w-none">
            <picture className="photo-fade-live">
              <source
                media="(min-width: 1024px)"
                type="image/webp"
                srcSet="/marketing/home-hero-door-scan-480w.webp 480w, /marketing/home-hero-door-scan-800w.webp 800w, /marketing/home-hero-door-scan-1200w.webp 1200w"
                sizes="(min-width: 1024px) 500px, 100vw"
              />
              <source
                media="(min-width: 1024px)"
                srcSet="/marketing/home-hero-door-scan-480w.jpg 480w, /marketing/home-hero-door-scan-800w.jpg 800w, /marketing/home-hero-door-scan-1200w.jpg 1200w"
                sizes="(min-width: 1024px) 500px, 100vw"
              />
              <source
                type="image/webp"
                srcSet="/marketing/home-hero-door-scan-mobile-480w.webp 480w, /marketing/home-hero-door-scan-mobile-800w.webp 800w"
                sizes="100vw"
              />
              <img
                src="/marketing/home-hero-door-scan-mobile-800w.jpg"
                srcSet="/marketing/home-hero-door-scan-mobile-480w.jpg 480w, /marketing/home-hero-door-scan-mobile-800w.jpg 800w"
                sizes="100vw"
                alt="A guest holds up a phone showing a QR ticket while door staff scan it with another phone at a night event"
                width={800}
                height={600}
                fetchPriority="high"
                decoding="async"
                className="photo-fade aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
              />
            </picture>
            {showFadeFallback ? (
              <picture className="photo-fade-fallback">
                <source
                  media="(min-width: 1024px)"
                  type="image/webp"
                  srcSet="/marketing/home-hero-door-scan-faded-800w.webp 800w, /marketing/home-hero-door-scan-faded-1200w.webp 1200w"
                  sizes="(min-width: 1024px) 500px, 100vw"
                />
                <img
                  src="/marketing/home-hero-door-scan-mobile-faded-800w.webp"
                  alt="A guest holds up a phone showing a QR ticket while door staff scan it with another phone at a night event"
                  width={800}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
                />
              </picture>
            ) : null}
            <span className="absolute left-[9%] top-[14%] inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-secondary shadow-lg shadow-black/20 ring-1 ring-black/5">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-cta text-white">
                <CheckIcon className="h-3.5 w-3.5" aria-hidden />
              </span>
              Valid ticket
            </span>
            <figcaption className="absolute bottom-[9%] right-[9%] hidden rounded-full bg-white px-3 py-1 text-xs font-bold text-secondary shadow-md ring-1 ring-black/5 lg:block">
              {scannerAppHost()} · web only
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="upcoming" className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="badge badge-primary badge-soft font-bold uppercase tracking-wide">
            For guests
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Upcoming events</h2>
              <p className="mt-2 max-w-xl text-lg text-base-content/70">
                Browse, pay securely, and get an instant QR ticket on your phone.
              </p>
            </div>
            <Link href="/events" className="link link-hover link-primary font-bold">
              Browse all events
            </Link>
          </div>

          {upcoming.length === 0 ? (
            <div className="card card-border bg-base-100 shadow-md mt-8">
              <div className="card-body">
                <h3 className="text-xl font-bold">No upcoming events listed yet</h3>
                <p className="text-base-content/70">
                  New listings appear here when the event date is still ahead. You can still browse the
                  full events page.
                </p>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <LandingLink href="/events" variant="secondary">Browse events</LandingLink>
                  <LandingLink href={SELL_PATH}>List your event free</LandingLink>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {upcoming.map((event) => (
                <article key={event.id} className="card card-border bg-base-100 shadow-md">
                  <div className="card-body [&_p]:grow-0">
                    <h3 className="text-xl font-extrabold">{event.title}</h3>
                    <p className="text-sm text-base-content/70">{formatEventWhen(event.date)}</p>
                    <p className="text-sm text-base-content/70">{event.location}</p>
                    <p className="text-xl font-extrabold">{formatPrice(event.price)}</p>
                    <p className="text-sm text-base-content/60">{event.total_tickets} tickets available</p>
                    <LandingLink href={`/events/${event.id}`} variant="secondary" className="mt-2 self-start">
                      {GET_TICKETS_LABEL}
                    </LandingLink>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <PricingSection
        eyebrow="How pricing works"
        heading="Buyers pay the platform fee. You keep the ticket price."
        exampleMode="fee"
      />

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="badge badge-primary badge-soft font-bold uppercase tracking-wide">
            From listing to the door
          </p>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Set up in minutes. Stay paperless the whole way.
          </h2>
          <p className="mt-3 max-w-2xl text-lg text-base-content/70">
            The same organizer path Tikiti already offers: list the event, sell QR tickets, scan at
            the door, then settle.
          </p>
          <ul className="steps steps-vertical mt-8 w-full max-w-3xl">
            {STEPS.map((step, index) => (
              <li key={step.title} className="step step-primary" data-content={index + 1}>
                <div className="text-left">
                  <h3 className="text-lg font-extrabold">{step.title}</h3>
                  <p className="mt-1 text-sm font-normal text-base-content/70">{step.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-gradient-to-br from-secondary via-primary to-neutral py-16 text-neutral-content sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="badge badge-outline border-neutral-content/40 bg-base-100/15 font-bold uppercase tracking-wide text-neutral-content">
              For event organizers
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Your door team, in the browser
            </h2>
            <p className="mt-4 text-lg text-neutral-content/90">{ORGANIZER_APP.description}</p>
            <ul className="mt-6 space-y-2 text-neutral-content">
              {ORGANIZER_APP.features.map((feature) => (
                <li key={feature} className="pl-6 relative before:absolute before:left-0 before:top-2 before:h-3 before:w-3 before:rounded-full before:bg-accent">
                  {feature}
                </li>
              ))}
              <li className="relative pl-6 before:absolute before:left-0 before:top-2 before:h-3 before:w-3 before:rounded-full before:bg-accent">
                Door team members can be invited from the event edit page
              </li>
            </ul>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <LandingLink href={SELL_PATH} variant="onGreen">
                Create an event — get scanner access
              </LandingLink>
              <ScannerAppLink variant="outline" label="Open scanner" />
            </div>
            <p className="mt-3 text-sm text-neutral-content/80">
              Free at {SCANNER_APP_URL.replace(/^https?:\/\//, "")} — web only, no app download required.
            </p>
          </div>
          <div className="mx-auto w-44 rounded-[28px] bg-neutral p-2.5 shadow-xl" aria-hidden="true">
            <div className="flex h-72 flex-col gap-2 rounded-[20px] bg-base-200 p-3 text-base-content">
              <p className="text-xs font-bold">Tikiti Scanner</p>
              <p className="text-[11px] text-secondary">{SCANNER_APP_URL.replace(/^https?:\/\//, "")}</p>
              <div className="grid flex-1 place-items-center rounded-xl border-2 border-dashed border-secondary text-[11px] font-bold text-secondary">
                Camera in the browser
              </div>
              <div className="rounded-xl bg-primary py-2 text-center text-xs font-extrabold text-primary-content">
                Valid ticket
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-gradient-to-br from-secondary via-primary to-neutral py-14 text-center text-neutral-content">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Ready to list your event?</h2>
          <p className="mt-3 text-lg text-neutral-content/90">
            Create your organizer account, list free, and go paperless from ticket sale to the front
            door. You keep 100% of ticket face value.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <LandingLink href={SELL_PATH} variant="onGreen">
              Start selling — it&apos;s free to list
            </LandingLink>
            <LandingLink href="#upcoming" variant="ghostOnGreen">
              Browse events
            </LandingLink>
          </div>
        </div>
      </section>
    </div>
  );
}
