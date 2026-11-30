"use client";
import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { usePathname } from "next/navigation";
import { SCANNER_APP_URL } from "@/constants/branding";
import { POWERED_BY_LINE, SELL_PATH } from "@/constants/landing";
import {
  FaFacebook,
  FaInstagram,
  FaTiktok,
  FaYoutube,
} from "react-icons/fa";

export default function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subscribeMessage, setSubscribeMessage] = useState<string | null>(null);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);

  const handleSubscribe = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubscribeMessage(null);
    setSubscribeError(null);

    if (!email.trim()) {
      setSubscribeError("Please enter your email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("https://formspree.io/f/mrgvvqel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email: email.trim() }),
      });

      if (!response.ok) {
        setSubscribeError("Subscription failed. Please try again.");
        return;
      }

      setSubscribeMessage("Thank you for subscribing!");
      setEmail("");
    } catch {
      setSubscribeError("Unable to subscribe right now. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (pathname === "/scan") return null;

  return (
    <footer className="on-dark bg-neutral pb-[var(--mobile-nav-offset)] text-neutral-content md:pb-0">
      <div className="footer footer-vertical mx-auto max-w-6xl px-4 py-12 sm:footer-horizontal sm:px-6">
        <div>
          <Link href="/" className="inline-flex" aria-label="Tikiti home">
            <Image
              src="/tikiti-wordmark.png"
              alt="tikiti."
              width={110}
              height={40}
              className="h-10 w-auto"
            />
          </Link>
          <p className="max-w-xs text-sm leading-relaxed">
            Paperless event ticketing in South Africa. Organizers keep 100% of ticket face value.
            Buyers pay a small platform fee at checkout.
          </p>
          <p className="text-sm leading-relaxed">
            IZIBONELO TECH PTY LTD
            <br />
            Durban, South Africa
            <br />
            <a className="link link-hover font-semibold" href="tel:+27610692364">
              +27 61 069 2364
            </a>
            <br />
            <a className="link link-hover font-semibold" href="mailto:info@tikiti.fun">
              info@tikiti.fun
            </a>
          </p>
          <div className="mt-2 flex items-center gap-2">
            <a href="https://www.facebook.com/tiikiitii" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="btn btn-square btn-sm border-0 bg-base-100/10 text-neutral-content hover:bg-primary">
              <FaFacebook className="h-5 w-5" />
            </a>
            <a href="https://www.instagram.com/tikiti_fun" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="btn btn-square btn-sm border-0 bg-base-100/10 text-neutral-content hover:bg-primary">
              <FaInstagram className="h-5 w-5" />
            </a>
            <a href="https://www.tiktok.com/@tikiti.fun" target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="btn btn-square btn-sm border-0 bg-base-100/10 text-neutral-content hover:bg-primary">
              <FaTiktok className="h-5 w-5" />
            </a>
            <a href="https://www.youtube.com/@tikiti_fun" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="btn btn-square btn-sm border-0 bg-base-100/10 text-neutral-content hover:bg-primary">
              <FaYoutube className="h-5 w-5" />
            </a>
          </div>
        </div>

        <nav>
          <h2 className="footer-title">For guests</h2>
          <Link className="link link-hover font-semibold" href="/events">Browse events</Link>
          <Link className="link link-hover font-semibold" href="/login">Sign in</Link>
        </nav>

        <nav>
          <h2 className="footer-title">For organizers</h2>
          <Link className="link link-hover font-semibold" href={SELL_PATH}>Sell tickets</Link>
          <Link className="link link-hover font-semibold" href="/sell#pricing">How pricing works</Link>
          <Link className="link link-hover font-semibold" href="/login?redirect=/dashboard/create-event">Create organizer account</Link>
          <a className="link link-hover font-semibold" href={SCANNER_APP_URL}>Tikiti Scanner</a>
        </nav>

        <form onSubmit={handleSubscribe}>
          <h2 className="footer-title">Support</h2>
          <Link className="link link-hover font-semibold" href="/faq">FAQ</Link>
          <Link className="link link-hover font-semibold" href="/help">Help Centre</Link>
          <Link className="link link-hover font-semibold" href="/contact">Contact</Link>
          <Link className="link link-hover font-semibold" href="/terms">Terms</Link>
          <Link className="link link-hover font-semibold" href="/privacy">Privacy</Link>
          <label htmlFor="footer-email" className="label mt-2 font-semibold text-neutral-content">
            Email updates
          </label>
          <input
            id="footer-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="input input-sm w-full border-base-100/15 bg-base-100/10 text-neutral-content placeholder:text-neutral-content/50"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary btn-sm"
          >
            {isSubmitting ? "Subscribing..." : "Subscribe"}
          </button>
          {subscribeMessage && <p className="text-sm text-success" role="status">{subscribeMessage}</p>}
          {subscribeError && <p className="text-sm text-error" role="alert">{subscribeError}</p>}
        </form>
      </div>
      <div className="border-t border-base-100/10">
        <p className="mx-auto max-w-6xl px-4 py-4 text-sm text-neutral-content/70 sm:px-6">
          © {new Date().getFullYear()} IZIBONELO TECH PTY LTD. All rights reserved.
        </p>
        <p className="mx-auto max-w-6xl px-4 pb-6 text-sm text-neutral-content/70 sm:px-6">{POWERED_BY_LINE}</p>
      </div>
    </footer>
  );
}
