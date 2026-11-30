"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/utils/supabaseClient";
import { isStaffOrAdmin } from "@/utils/roles";
import { persistAuthRedirectPath } from "@/utils/authRedirect";
import { supabaseAuthStorageKeys } from "@/lib/scanner/ticketScan";
import StaffTicketScanner from "@/components/StaffTicketScanner";
import { SCAN_APP_HREF, SCAN_DENIED_BODY, SCAN_DENIED_TITLE } from "@/constants/scanCopy";

const LOGIN_HREF = "/login?redirect=%2Fscan";

function clearLocalAuthSession() {
  if (typeof window === "undefined") return;
  for (const key of supabaseAuthStorageKeys(Object.keys(localStorage))) {
    localStorage.removeItem(key);
  }
}

type AccessState = "loading" | "anonymous" | "denied" | "ready";

function FullScreenStatus({ label }: { label: string }) {
  return (
    <div className="on-dark fixed inset-0 z-[80] flex flex-col items-center justify-center bg-neutral text-white">
      <span className="loading loading-spinner loading-lg text-primary" aria-hidden />
      <p className="mt-4 text-gray-300">{label}</p>
    </div>
  );
}

export default function ScanPage() {
  const router = useRouter();
  const [access, setAccess] = useState<AccessState>("loading");

  useEffect(() => {
    let cancelled = false;

    const applySession = (session: Session | null) => {
      if (cancelled) return;
      const user = session?.user ?? null;
      if (!user) {
        setAccess("anonymous");
        persistAuthRedirectPath("/scan");
        router.replace(LOGIN_HREF);
        return;
      }
      // Same rule as POST /api/validate-ticket: staff/admin live in app_metadata only.
      setAccess(isStaffOrAdmin(user) ? "ready" : "denied");
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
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
  }, [router]);

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) clearLocalAuthSession();
    } catch {
      // Offline revoke can fail. Still drop the browser session below.
      clearLocalAuthSession();
    }
    persistAuthRedirectPath("/scan");
    // Full navigation so a failed revoke cannot leave an in-memory session
    // that immediately sends the login page back to /scan.
    window.location.assign(LOGIN_HREF);
  };

  if (access === "loading" || access === "anonymous") {
    return (
      <FullScreenStatus
        label={access === "anonymous" ? "Redirecting to sign in…" : "Checking access…"}
      />
    );
  }

  if (access === "denied") {
    return (
      <div className="on-dark fixed inset-0 z-[80] flex items-center justify-center bg-neutral px-6 text-center text-white">
        <div className="max-w-sm">
          <Image src="/tikiti-wordmark-on-black.png" alt="tikiti." width={120} height={40} className="mx-auto mb-6 h-10 w-auto" />
          <h1 className="text-2xl font-bold">{SCAN_DENIED_TITLE}</h1>
          <p className="mt-3 text-neutral-content/80">{SCAN_DENIED_BODY}</p>
          <a href={SCAN_APP_HREF} className="btn btn-pill mt-6 bg-white text-secondary hover:bg-green-50">
            Open scan.tikiti.fun
          </a>
          <button
            type="button"
            onClick={() => {
              void signOut();
            }}
            className="btn btn-ghost btn-pill mt-3 text-white"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return <StaffTicketScanner onLogout={() => { void signOut(); }} />;
}
