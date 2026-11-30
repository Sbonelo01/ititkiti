"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import { getProductRole } from "@/utils/roles";
import { User } from "@supabase/supabase-js";
import {
  ArrowRightOnRectangleIcon,
  TicketIcon,
} from "@heroicons/react/24/outline";
import { LandingLink } from "@/components/landing/LandingLink";
import { SELL_PATH } from "@/constants/landing";
import { DESKTOP_SELL_LABEL, MOBILE_SELL_LABEL } from "@/constants/navCopy";

function mobileNavLinkClass(active: boolean) {
  return active ? "dock-active text-xs font-bold text-secondary" : "text-xs font-bold text-base-content";
}

export default function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [ticketCount, setTicketCount] = useState<number>(0);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const getInitialSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setUserRole(getProductRole(session?.user));
      setLoading(false);
    };

    getInitialSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setUser(session?.user ?? null);
        setUserRole(getProductRole(session?.user));
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const fetchTicketCount = async () => {
      if (!user) {
        setTicketCount(0);
        return;
      }

      try {
        if (userRole === "organizer") {
          const { data: events } = await supabase
            .from("events")
            .select("id")
            .eq("organizer_id", user.id);

          if (events && events.length > 0) {
            const eventIds = events.map(event => event.id);
            const { count } = await supabase
              .from("tickets")
              .select("*", { count: "exact", head: true })
              .in("event_id", eventIds);

            setTicketCount(count || 0);
          } else {
            setTicketCount(0);
          }
        } else {
          const { count } = await supabase
            .from("tickets")
            .select("*", { count: "exact", head: true })
            .eq("email", user.email);

          setTicketCount(count || 0);
        }
      } catch (error) {
        console.error("Error fetching ticket count:", error);
        setTicketCount(0);
      }
    };

    fetchTicketCount();
  }, [user, userRole]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (media.matches) setMenuOpen(false);
    };
    closeOnDesktop();
    media.addEventListener("change", closeOnDesktop);
    return () => media.removeEventListener("change", closeOnDesktop);
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (pathname === "/scan") return null;

  const isHomeActive = pathname === "/";
  const isEventsActive = pathname === "/events" || pathname.startsWith("/events/");
  const isSellActive = pathname === SELL_PATH || pathname.startsWith("/dashboard/create-event");
  const isAccountActive =
    pathname.startsWith("/dashboard") && !pathname.startsWith("/dashboard/create-event");
  const pricingHref = pathname === SELL_PATH ? "/sell#pricing" : "/#pricing";

  const linkClass = (active: boolean) =>
    `font-semibold ${active ? "menu-focus bg-primary/10 text-secondary" : "text-base-content"}`;

  const navLinks = (placement: "desktop" | "drawer") => (
    <>
      <li>
        <Link href="/" className={linkClass(isHomeActive)} aria-current={isHomeActive ? "page" : undefined}>
          Home
        </Link>
      </li>
      <li>
        <Link href="/events" className={linkClass(isEventsActive)} aria-current={isEventsActive ? "page" : undefined}>
          Events
        </Link>
      </li>
      <li>
        <Link href={SELL_PATH} className={linkClass(isSellActive)} aria-current={isSellActive ? "page" : undefined}>
          For organizers
        </Link>
      </li>
      <li>
        <Link href={pricingHref} className={linkClass(false)}>
          Pricing
        </Link>
      </li>
      {!loading && user ? (
        <li>
          <Link href="/dashboard" className={linkClass(isAccountActive)}>
            Dashboard
          </Link>
        </li>
      ) : (
        <li>
          <Link href="/login" className={linkClass(pathname === "/login")}>
            Sign in
          </Link>
        </li>
      )}
      {!loading && user && (
        <li>
          <button type="button" onClick={handleSignOut} className="font-semibold text-base-content">
            <ArrowRightOnRectangleIcon className="h-5 w-5" aria-hidden />
            Sign out
          </button>
        </li>
      )}
      {placement === "drawer" && (
        <li className="mt-2">
          <LandingLink href={SELL_PATH} className="w-full">
            Start selling — free to list
          </LandingLink>
        </li>
      )}
    </>
  );

  return (
    <>
      <div className="drawer">
        <input
          id="primary-drawer"
          type="checkbox"
          className="drawer-toggle"
          checked={menuOpen}
          onChange={(event) => setMenuOpen(event.target.checked)}
          aria-hidden="true"
          tabIndex={-1}
        />
        <div className="drawer-content">
          <header className="navbar fixed top-0 left-0 z-50 h-16 w-full border-b border-base-300 bg-base-200/95 px-0 backdrop-blur-md md:h-20">
            <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-4 px-4 md:px-6">
              <div className="navbar-start w-auto gap-4">
                <Link href="/" className="flex shrink-0 items-center" aria-label="Tikiti home">
                  <Image
                    src="/tikiti-wordmark.png"
                    alt="tikiti."
                    width={110}
                    height={40}
                    className="h-10 w-auto"
                    priority
                  />
                </Link>

                {!loading && user && ticketCount > 0 && (
                  <Link
                    href="/dashboard"
                    className="badge badge-primary badge-soft gap-1 touch-target"
                    aria-label={`${ticketCount} tickets in dashboard`}
                  >
                    <TicketIcon className="h-4 w-4" />
                    <span className="font-semibold">{ticketCount}</span>
                  </Link>
                )}
              </div>

              <div className="navbar-end hidden w-auto md:flex">
                <ul className="menu menu-horizontal items-center px-1">
                  {navLinks("desktop")}
                </ul>
                <LandingLink href={SELL_PATH} className="ml-2">
                  Start selling — free to list
                </LandingLink>
              </div>

              <button
                type="button"
                className="btn btn-outline site-menu-button text-green-700 drawer-button ml-auto md:hidden"
                aria-expanded={menuOpen}
                aria-controls="primary-navigation"
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? "Close" : "Menu"}
              </button>
            </div>
          </header>
        </div>
        <div className="drawer-side z-[60]">
          <label htmlFor="primary-drawer" aria-label="Close menu" className="drawer-overlay" />
          <ul id="primary-navigation" aria-label="Primary" className="menu min-h-full w-80 bg-base-100 p-4 text-base-content">
            {navLinks("drawer")}
          </ul>
        </div>
      </div>

      <nav
        className="dock dock-md mobile-bottom-nav z-50 md:hidden"
        aria-label="Mobile"
      >
        <Link href="/" className={mobileNavLinkClass(isHomeActive)} aria-current={isHomeActive ? "page" : undefined}>
          <span className="dock-label">Home</span>
        </Link>
        <Link href="/events" className={mobileNavLinkClass(isEventsActive)} aria-current={isEventsActive ? "page" : undefined}>
          <span className="dock-label">Events</span>
        </Link>
        <Link
          href={SELL_PATH}
          className={`bg-primary font-bold text-primary-content ${isSellActive ? "dock-active" : ""}`}
          aria-current={isSellActive ? "page" : undefined}
        >
          <span className="dock-label whitespace-nowrap text-xs font-bold">
            <span className="sm:hidden">{MOBILE_SELL_LABEL}</span>
            <span className="hidden sm:inline">{DESKTOP_SELL_LABEL}</span>
          </span>
        </Link>
        {!loading && user ? (
          <Link href="/dashboard" className={mobileNavLinkClass(isAccountActive)} aria-current={isAccountActive ? "page" : undefined}>
            <span className="dock-label">You</span>
          </Link>
        ) : (
          <Link href="/login" className={mobileNavLinkClass(pathname === "/login")} aria-current={pathname === "/login" ? "page" : undefined}>
            <span className="dock-label">Sign in</span>
          </Link>
        )}
      </nav>
    </>
  );
}
