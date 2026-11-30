"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/utils/supabaseClient";
import { getOAuthRedirectTo, persistAuthRedirectPath } from "@/utils/authRedirect";
import { linkScannerMemberships } from "@/lib/scanner/linkScannerMemberships";

function GoogleGlyph() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

type ScanLoginProps = {
  returnPath: string;
};

export default function ScanLogin({ returnPath }: ScanLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const createAccountHref = `/login?redirect=${encodeURIComponent(returnPath)}`;

  const handlePassword = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setPasswordLoading(true);
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setError(signInError.message);
      setPasswordLoading(false);
      return;
    }
    if (data.session?.access_token) {
      await linkScannerMemberships(data.session.access_token);
    }
    setPasswordLoading(false);
  };

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    persistAuthRedirectPath(returnPath);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getOAuthRedirectTo(window.location.origin),
        queryParams: { prompt: "select_account" },
      },
    });
    if (oauthError) {
      setError(oauthError.message);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="on-dark fixed inset-0 z-[80] flex items-center justify-center bg-neutral px-4 text-neutral-content">
      <div className="card card-border w-full max-w-sm bg-neutral text-neutral-content">
        <div className="card-body">
          <h1 className="text-2xl font-bold">Staff scanner</h1>
          <p className="!grow-0 text-sm text-neutral-content/70">
            Sign in with the email an organizer invited. Google sign-in alone does not grant access.
          </p>

          <button
            type="button"
            onClick={() => {
              void handleGoogle();
            }}
            disabled={passwordLoading || googleLoading}
            className="btn btn-block bg-base-100 text-base-content hover:bg-base-200"
          >
            {googleLoading ? (
              "Continuing with Google…"
            ) : (
              <>
                <GoogleGlyph />
                Continue with Google
              </>
            )}
          </button>

          <div className="divider text-sm text-neutral-content/60">or email</div>

          <form onSubmit={(event) => { void handlePassword(event); }} className="space-y-3">
            <label className="label font-semibold text-neutral-content" htmlFor="scan-email">
              Email
            </label>
            <input
              id="scan-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="input w-full bg-base-100 text-base-content"
            />
            <label className="label font-semibold text-neutral-content" htmlFor="scan-password">
              Password
            </label>
            <input
              id="scan-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="input w-full bg-base-100 text-base-content"
            />
            {error && (
              <div role="alert" className="alert alert-error alert-soft text-sm">
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={passwordLoading || googleLoading}
              className="btn btn-primary btn-block"
            >
              {passwordLoading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="!grow-0 text-center text-sm text-neutral-content/70">
            No account yet?{" "}
            <a href={createAccountHref} className="font-semibold text-[#22C55E] underline">
              Create one
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
