"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircleIcon,
  ClockIcon,
  EnvelopeIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import ScannerAppLink from "@/components/ScannerAppLink";
import {
  DOOR_TEAM_SIGNED_OUT,
  doorTeamDuplicateMessage,
  doorTeamRemoveConfirm,
  doorTeamStatus,
  formatDoorTeamAddedOn,
  isDuplicateDoorEmail,
  normalizeDoorEmail,
} from "@/components/doorTeam";
import { scannerAppHost } from "@/constants/branding";
import { supabase } from "@/utils/supabaseClient";

interface ScannerMember {
  id: string;
  invited_email: string;
  user_id: string | null;
  created_at: string;
}

interface DoorTeamSectionProps {
  eventId: string;
  onCountChange?: (count: number) => void;
}

const STEPS = [
  {
    title: "Add their email",
    body: "The email they use (or will use) for Tikiti. We don't email them, so give them a heads-up.",
  },
  {
    title: "They sign in at the scanner",
    body: "With a Tikiti account on that same, verified email. Any account type works.",
  },
  {
    title: "Scan QR tickets at the door",
    body: "On any phone or tablet browser. Remove access any time.",
  },
] as const;

export default function DoorTeamSection({ eventId, onCountChange }: DoorTeamSectionProps) {
  const scannerHost = scannerAppHost();
  const [members, setMembers] = useState<ScannerMember[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedEmail, setAddedEmail] = useState<string | null>(null);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  }, []);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setError(DOOR_TEAM_SIGNED_OUT);
        return;
      }

      const res = await fetch(`/api/events/${eventId}/scanner-members`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || "Failed to load door team");
        return;
      }

      const body = await res.json();
      setMembers(body.members ?? []);
    } finally {
      setLoading(false);
    }
  }, [eventId, getAccessToken]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    onCountChange?.(members.length);
  }, [members.length, onCountChange]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setAddedEmail(null);

    const normalized = normalizeDoorEmail(email);

    try {
      if (isDuplicateDoorEmail(normalized, members)) {
        setError(doorTeamDuplicateMessage(normalized));
        return;
      }

      const token = await getAccessToken();
      if (!token) {
        setError(DOOR_TEAM_SIGNED_OUT);
        return;
      }

      const res = await fetch(`/api/events/${eventId}/scanner-members`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: normalized }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const apiError = typeof body.error === "string" ? body.error : "Failed to add member";
        setError(apiError === "Not signed in" ? DOOR_TEAM_SIGNED_OUT : apiError);
        return;
      }

      setEmail("");
      setAddedEmail(normalized);
      await loadMembers();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (member: ScannerMember) => {
    const confirmed = window.confirm(doorTeamRemoveConfirm(member.invited_email));
    if (!confirmed) return;

    setError(null);
    setAddedEmail(null);

    const token = await getAccessToken();
    if (!token) {
      setError(DOOR_TEAM_SIGNED_OUT);
      return;
    }

    const res = await fetch(`/api/events/${eventId}/scanner-members/${member.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Failed to revoke access");
      return;
    }

    await loadMembers();
  };

  return (
    <section
      id="door-team"
      aria-labelledby="door-team-title"
      className="mt-6 scroll-mt-24 rounded-box border border-green-200 bg-base-100 p-5 shadow-sm sm:p-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="badge badge-primary badge-soft font-bold uppercase tracking-wide">
            Door team &amp; scanning
          </p>
          <h2 id="door-team-title" className="mt-3 text-2xl font-extrabold tracking-tight text-base-content">
            Who&apos;s scanning tickets at the door?
          </h2>
          <p className="mt-2 max-w-2xl text-base-content/70">
            You can always scan this event yourself. Add helpers here so they can scan too. Access
            covers this event only.
          </p>
        </div>
        <ScannerAppLink variant="secondary" className="w-full shrink-0 sm:w-auto" />
      </div>

      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="rounded-xl bg-green-50 p-4">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-sm font-bold text-primary-content">
              {index + 1}
            </span>
            <p className="mt-3 font-bold text-base-content">
              {index === 1 ? `They sign in at ${scannerHost}` : step.title}
            </p>
            <p className="mt-1 text-sm text-base-content/70">{step.body}</p>
          </li>
        ))}
      </ol>

      <form onSubmit={handleAdd} className="mt-6">
        <label htmlFor="door-email" className="label font-semibold text-base-content">
          Door staff email
        </label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <EnvelopeIcon
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-base-content/40"
              aria-hidden
            />
            <input
              id="door-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="volunteer@example.com"
              className="input h-12 w-full rounded-xl pl-10"
              required
              disabled={submitting}
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !email.trim()}
            className="btn btn-primary btn-pill h-12 min-h-12 px-6 font-bold [--size:3rem]"
          >
            {submitting ? "Adding…" : "Add to door team"}
          </button>
        </div>
        <p className="mt-2 text-sm text-base-content/70">
          Use the email on their Tikiti account. No account yet? They can sign up free at tikiti.fun.
        </p>
      </form>

      {error ? (
        <div role="alert" className="alert alert-soft alert-error mt-4">
          <span>{error}</span>
        </div>
      ) : null}
      {addedEmail ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl bg-green-50 p-3 text-sm text-base-content"
        >
          <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <p>
            <strong>Added {addedEmail}.</strong> Let them know to open {scannerHost} and sign in with
            that email.
          </p>
        </div>
      ) : null}

      <div className="mt-6">
        <h3 className="text-sm font-bold uppercase tracking-wide text-base-content/60">
          Door team · {members.length}
        </h3>
        {loading ? (
          <p className="mt-3 text-sm text-base-content/70">Loading door team…</p>
        ) : members.length === 0 ? (
          error ? null : (
          <div className="mt-3 rounded-xl border border-dashed border-primary/30 bg-green-50 px-6 py-10 text-center">
            <UserGroupIcon className="mx-auto h-8 w-8 text-primary" aria-hidden />
            <p className="mt-3 font-bold text-base-content">No door staff yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-base-content/70">
              You can scan this event yourself at {scannerHost}. Expecting a crowd? Add a helper&apos;s
              email above.
            </p>
          </div>
          )
        ) : (
          <ul className="mt-3 divide-y divide-base-300 overflow-hidden rounded-xl border border-base-300">
            {members.map((member) => {
              const status = doorTeamStatus(member.user_id);
              return (
                <li
                  key={member.id}
                  className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-base-content">{member.invited_email}</p>
                    <p className="text-sm text-base-content/60">
                      Added {formatDoorTeamAddedOn(member.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        status.signedIn
                          ? "inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-800 ring-1 ring-green-200"
                          : "inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700 ring-1 ring-gray-200"
                      }
                    >
                      {status.signedIn ? (
                        <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <ClockIcon className="h-3.5 w-3.5" aria-hidden />
                      )}
                      {status.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRevoke(member)}
                      className="btn btn-ghost btn-sm rounded-full px-3 font-semibold text-error hover:bg-error/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error"
                      aria-label={`Remove ${member.invited_email} from door team`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
