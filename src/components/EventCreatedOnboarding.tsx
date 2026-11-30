"use client";

import { useEffect, useState } from "react";
import CopyToast, { useCopyToast } from "@/components/CopyToast";
import EventOnboardingModal from "@/components/EventOnboardingModal";
import TikitiWordmark from "@/components/TikitiWordmark";
import { ORGANIZER_COPY } from "@/constants/organizerCopy";
import { supabase } from "@/utils/supabaseClient";

type WelcomeEmailStatus = {
  sent: boolean;
  reason?: string;
};

type EventCreatedOnboardingProps = {
  eventId: string;
  eventTitle: string;
  welcomeEmail?: WelcomeEmailStatus | null;
  onGoToDashboard: () => void;
};

const DO_NOT_RETRY = new Set([
  "not_configured",
  "no_recipient",
  "already_sent",
  "in_flight",
  "forbidden",
  "not_found",
]);

function shouldRetryWelcomeEmail(welcome: WelcomeEmailStatus | null | undefined): boolean {
  if (!welcome) return true;
  if (welcome.sent) return false;
  if (!welcome.reason) return true;
  if (DO_NOT_RETRY.has(welcome.reason)) return false;
  if (welcome.reason.startsWith("brevo_http_4")) return false;
  return true;
}

export default function EventCreatedOnboarding({
  eventId,
  eventTitle,
  welcomeEmail = null,
  onGoToDashboard,
}: EventCreatedOnboardingProps) {
  const [modalOpen, setModalOpen] = useState(true);
  const { message, showToast } = useCopyToast();

  useEffect(() => {
    showToast(ORGANIZER_COPY.toasts.eventCreated);
  }, [showToast]);

  useEffect(() => {
    if (!shouldRetryWelcomeEmail(welcomeEmail)) return;
    async function notify() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) {
          console.error(
            "[organizer-welcome-email] no session for backup send; the create request should already have sent"
          );
          return;
        }
        const res = await fetch("/api/organizer/welcome-email", {
          method: "POST",
          keepalive: true,
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ eventId }),
        });
        if (!res.ok) {
          console.error("[organizer-welcome-email] backup send failed", res.status);
        }
      } catch (err) {
        console.error("[organizer-welcome-email] backup send failed", err);
      }
    }
    void notify();
  }, [eventId, welcomeEmail]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-base-200 px-4 py-10">
      <div className="card card-border bg-base-100 shadow-md w-full max-w-md">
        <div className="card-body items-center text-center">
          <TikitiWordmark />
          <h1 className="text-2xl font-bold text-base-content">{ORGANIZER_COPY.onboarding.headline}</h1>
          <p className="!grow-0 text-base-content/70">{eventTitle}</p>
          {!modalOpen && (
            <button
              type="button"
              onClick={onGoToDashboard}
              className="btn btn-primary btn-block"
            >
              {ORGANIZER_COPY.onboarding.gotItCta}
            </button>
          )}
        </div>
      </div>
      <EventOnboardingModal
        eventId={eventId}
        eventTitle={eventTitle}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onFinished={onGoToDashboard}
      />
      <CopyToast message={message} />
    </div>
  );
}
