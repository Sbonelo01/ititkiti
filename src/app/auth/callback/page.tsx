"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthPageSkeleton } from "@/components/AppLoadingSkeleton";
import { CtaLink } from "@/components/ui/CtaButton";
import {
  consumeAuthRedirectPath,
  establishOAuthSession,
  GOOGLE_SIGN_IN_INCOMPLETE_ERROR,
  oauthErrorFromParams,
  peekAuthRedirectPath,
  resolvePostAuthPath,
  safeAuthRedirectPath,
} from "@/utils/authRedirect";
import { userHasOrganizerEvents } from "@/utils/postAuthLanding";
import { linkScannerMemberships } from "@/lib/scanner/linkScannerMemberships";
import { supabase } from "@/utils/supabaseClient";

function AuthCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeAuthRedirectPath(
    searchParams.get("next") || peekAuthRedirectPath()
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hashParams = new URLSearchParams(
      typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : ""
    );
    const oauthError = oauthErrorFromParams(
      new URLSearchParams(searchParams.toString()),
      hashParams
    );
    if (oauthError) {
      setError(oauthError);
      return;
    }

    let cancelled = false;
    let settled = false;

    const timeout = window.setTimeout(() => {
      if (!cancelled && !settled) {
        settled = true;
        setError(GOOGLE_SIGN_IN_INCOMPLETE_ERROR);
      }
    }, 12000);

    const succeed = async (userId: string) => {
      if (cancelled || settled) return;
      settled = true;
      window.clearTimeout(timeout);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.access_token) {
          await linkScannerMemberships(session.access_token);
        }
        const destination = await resolvePostAuthPath(
          userId,
          next,
          userHasOrganizerEvents
        );
        if (cancelled) return;
        consumeAuthRedirectPath(searchParams.get("next"));
        router.replace(destination);
      } catch {
        if (!cancelled) {
          setError(GOOGLE_SIGN_IN_INCOMPLETE_ERROR);
        }
      }
    };

    const fail = (message: string) => {
      if (cancelled || settled) return;
      settled = true;
      window.clearTimeout(timeout);
      setError(message);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        void succeed(session.user.id);
      }
    });

    const code =
      searchParams.get("code") ||
      (typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("code")
        : null);

    void establishOAuthSession({
      code,
      getSession: async () => {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        return session?.user ? { user: { id: session.user.id } } : null;
      },
      exchangeCodeForSession: async (authCode) => {
        const { data, error } = await supabase.auth.exchangeCodeForSession(authCode);
        return {
          session: data.session?.user ? { user: { id: data.session.user.id } } : null,
          errorMessage: error?.message ?? null,
        };
      },
    }).then((result) => {
      if (cancelled || settled) return;
      if (result.session) {
        void succeed(result.session.user.id);
        return;
      }
      if (result.errorMessage) {
        fail(result.errorMessage);
      }
    }).catch(() => {
      fail(GOOGLE_SIGN_IN_INCOMPLETE_ERROR);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      window.clearTimeout(timeout);
    };
  }, [next, router, searchParams]);

  if (!error) {
    return <AuthPageSkeleton />;
  }

  const loginHref = `/login?redirect=${encodeURIComponent(next)}`;

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center px-4 py-16">
      <div className="card card-border bg-base-100 shadow-md w-full max-w-md">
        <div className="card-body items-center text-center">
          <h1 className="text-2xl font-bold text-base-content">Google sign-in failed</h1>
          <p role="alert" className="alert alert-error alert-soft text-sm">
            {error}
          </p>
          <CtaLink href={loginHref} variant="primary" className="w-full">
            Back to sign in
          </CtaLink>
          <p className="text-sm text-base-content/60">
            Or{" "}
            <Link href="/" className="link link-hover link-primary font-semibold">
              return home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<AuthPageSkeleton />}>
      <AuthCallbackHandler />
    </Suspense>
  );
}
