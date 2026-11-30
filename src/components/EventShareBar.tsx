"use client";

import { useCallback, useState, type ReactNode } from "react";
import CopyToast, { useCopyToast } from "@/components/CopyToast";
import { ORGANIZER_COPY } from "@/constants/organizerCopy";
import {
  ShareIcon,
  LinkIcon,
  CheckIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";
import { FaWhatsapp, FaFacebook, FaXTwitter, FaTiktok } from "react-icons/fa6";
import {
  buildEmailShareUrl,
  buildEventShareMessage,
  buildFacebookShareUrl,
  buildTikTokShareUrl,
  buildWhatsAppShareUrl,
  buildXShareUrl,
  getEventShareUrl,
  type EventShareInput,
} from "@/utils/eventShare";

type EventShareBarProps = EventShareInput & {
  compact?: boolean;
};

const socialButtonBase = "btn btn-sm touch-target";

export default function EventShareBar({
  eventId,
  title,
  dateLabel,
  location,
  priceLabel,
  compact = false,
}: EventShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [tiktokReady, setTiktokReady] = useState(false);
  const { message: toastMessage, showToast } = useCopyToast();
  const url = getEventShareUrl(eventId);
  const message = buildEventShareMessage({ eventId, title, dateLabel, location, priceLabel });
  const tweetText = `Get tickets: ${title}`;

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast(ORGANIZER_COPY.toasts.linkCopied);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this event link:", url);
    }
  }, [showToast, url]);

  const nativeShare = useCallback(async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text: message, url });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    await copyLink();
  }, [copyLink, message, title, url]);

  const shareTikTok = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(message);
      setTiktokReady(true);
      window.setTimeout(() => setTiktokReady(false), 2500);
    } catch {
      window.prompt("Copy this event link for TikTok:", message);
    }
    window.open(buildTikTokShareUrl(), "_blank", "noopener,noreferrer");
  }, [message]);

  const iconBtn = (href: string, label: string, children: ReactNode, className: string) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={`${socialButtonBase} ${className}`}
    >
      {children}
    </a>
  );

  const toast = <CopyToast message={toastMessage} />;

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={nativeShare}
          className={`${socialButtonBase} btn-primary`}
        >
          <ShareIcon className="h-4 w-4" aria-hidden />
          Share
        </button>
        <button
          type="button"
          onClick={copyLink}
          className={`${socialButtonBase} btn-outline bg-base-100`}
        >
          {copied ? <CheckIcon className="h-4 w-4 text-primary" /> : <LinkIcon className="h-4 w-4" />}
          {copied ? "Copied" : "Copy link"}
        </button>
        <button
          type="button"
          onClick={shareTikTok}
          className={`${socialButtonBase} btn-neutral`}
          aria-label="Share on TikTok"
        >
          <FaTiktok className="h-4 w-4" aria-hidden />
          {tiktokReady ? "Copied!" : "TikTok"}
        </button>
        {toast}
      </div>
    );
  }

  return (
    <div className="card card-border bg-base-100 shadow-md">
      <div className="card-body p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <p className="text-sm font-bold text-base-content">Share this event</p>
          <p className="text-xs mt-0.5 text-base-content/60">Spread the word — sell more tickets</p>
        </div>
        <button
          type="button"
          onClick={nativeShare}
          className={`${socialButtonBase} btn-primary shrink-0`}
        >
          <ShareIcon className="h-5 w-5" aria-hidden />
          Share link
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {iconBtn(
          buildWhatsAppShareUrl(message),
          "Share on WhatsApp",
          <>
            <FaWhatsapp className="h-5 w-5" aria-hidden />
            <span className="text-sm">WhatsApp</span>
          </>,
          "bg-[#25D366] text-white border-0 hover:brightness-110"
        )}
        {iconBtn(
          buildFacebookShareUrl(url),
          "Share on Facebook",
          <>
            <FaFacebook className="h-5 w-5" aria-hidden />
            <span className="text-sm">Facebook</span>
          </>,
          "bg-[#1877F2] text-white border-0 hover:brightness-110"
        )}
        {iconBtn(
          buildXShareUrl(url, tweetText),
          "Share on X",
          <>
            <FaXTwitter className="h-5 w-5" aria-hidden />
            <span className="text-sm">X</span>
          </>,
          "btn-neutral"
        )}
        <button
          type="button"
          onClick={shareTikTok}
          aria-label="Share on TikTok"
          className={`${socialButtonBase} btn-neutral`}
        >
          <FaTiktok className="h-5 w-5" aria-hidden />
          <span className="text-sm">{tiktokReady ? "Copied!" : "TikTok"}</span>
        </button>
        {iconBtn(
          buildEmailShareUrl(`Tickets: ${title}`, message),
          "Share via email",
          <>
            <EnvelopeIcon className="h-5 w-5" aria-hidden />
            <span className="text-sm">Email</span>
          </>,
          "btn-outline bg-base-200"
        )}
        <button
          type="button"
          onClick={copyLink}
          className={`${socialButtonBase} btn-outline bg-base-200 col-span-2 sm:col-span-1`}
        >
          {copied ? (
            <CheckIcon className="h-5 w-5 text-primary" aria-hidden />
          ) : (
            <LinkIcon className="h-5 w-5" aria-hidden />
          )}
          {copied ? "Copied!" : "Copy link"}
        </button>
      </div>
      {toast}
      </div>
    </div>
  );
}
