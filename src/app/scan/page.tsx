"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/utils/supabaseClient";
import { allowlistedScanRedirect, scannerAccessPath } from "@/lib/scanner/scanRedirect";
import { clearScannerBrowserSession } from "@/lib/scanner/ticketScan";
import ScanLogin from "@/components/ScanLogin";
import StaffTicketScanner from "@/components/StaffTicketScanner";
import { SCAN_DENIED_BODY, SCAN_DENIED_TITLE } from "@/constants/scanCopy";

type AccessState = "loading" | "anonymous" | "denied" | "ready" | "error";

function FullScreenStatus({ label }: { label: string }) {
  return (
    <div className="on-dark fixed inset-0 z-[80] flex flex-col items-center justify-center bg-neutral text-white">
      <span className="loading loading-spinner loading-lg text-primary" aria-hidden />
      <p className="mt-4 text-gray-300">{label}</p>
    </div>
  );
}

async function resolveScannerAccess(
  session: Session,
  eventId: string | null
): Promise<Exclude<AccessState, "loading">> {
  try {
    const response = await fetch(scannerAccessPath(eventId), {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });
    if (response.status === 401) return "anonymous";
    const body = (await response.json().catch(() => null)) as { allowed?: boolean } | null;
    if (!response.ok || !body) return "error";
    return body.allowed ? "ready" : "denied";
  } catch {
    return "error";
  }
}

function ScanScreen() {
  const searchParams = useSearchParams();
  const eventId = searchParams.get("event");
  const returnPath = allowlistedScanRedirect(eventId ? `/scan?event=${eventId}` : "/scan");
  const [access, setAccess] = useState<AccessState>("loading");

  useEffect(() => {
    let cancelled = false;

    const applySession = (session: Session | null) => {
      if (cancelled) return;
      if (!session?.user || !session.access_token) {
        setAccess("anonymous");
        return;
      }
      setAccess("loading");
      void resolveScannerAccess(session, eventId).then((next) => {
        if (!cancelled) setAccess(next);
      });
    };

    void supabase.auth.getSession().then(({ data: { session } }) => {
      applySession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [eventId]);

  const signOut = async () => {
    await clearScannerBrowserSession({
      signOut: () => supabase.auth.signOut({ scope: "global" }),
      storageKeys: Object.keys(localStorage),
      removeItem: (key) => localStorage.removeItem(key),
    });
    window.location.assign(returnPath);
  };

  if (access === "loading") {
    return <FullScreenStatus label="Checking access…" />;
  }

  if (access === "anonymous") {
    return <ScanLogin returnPath={returnPath} />;
  }

  if (access === "error") {
    return (
      <div className="on-dark fixed inset-0 z-[80] flex items-center justify-center bg-neutral px-6 text-center text-white">
        <div className="max-w-sm">
          <h1 className="text-2xl font-bold">Couldn&apos;t check access</h1>
          <p className="mt-3 text-neutral-content/80">Check the connection and try again.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn btn-ghost btn-pill mt-6 text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (access === "denied") {
    return (
      <div className="on-dark fixed inset-0 z-[80] flex items-center justify-center bg-neutral px-6 text-center text-white">
        <div className="max-w-sm">
          <Image
            src="/tikiti-wordmark-on-black.png"
            alt="tikiti."
            width={120}
            height={40}
            className="mx-auto mb-6 h-10 w-auto"
          />
          <h1 className="text-2xl font-bold">{SCAN_DENIED_TITLE}</h1>
          <p className="mt-3 text-neutral-content/80">{SCAN_DENIED_BODY}</p>
          <button
            type="button"
            onClick={() => {
              void signOut();
            }}
            className="btn btn-ghost btn-pill mt-6 text-white"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return <StaffTicketScanner onLogout={() => { void signOut(); }} />;
}

export default function ScanPage() {
  return (
    <Suspense fallback={<FullScreenStatus label="Checking access…" />}>
      <ScanScreen />
    </Suspense>
  );
}
