"use client";

import { useCallback, useEffect, useState } from "react";
import { UserGroupIcon, TrashIcon, ClipboardDocumentIcon } from "@heroicons/react/24/outline";
import { supabase } from "@/utils/supabaseClient";
import { scanReturnPath } from "@/lib/scanner/scanRedirect";
import {
  scannerMemberStatus,
  scannerMemberStatusLabel,
  type ScannerMemberStatus,
} from "@/lib/scanner/scannerMemberStatus";

interface ScannerMember {
  id: string;
  invited_email: string;
  user_id: string | null;
  revoked_at: string | null;
  created_at: string;
  status?: ScannerMemberStatus;
}

interface DoorTeamSectionProps {
  eventId: string;
}

function statusBadgeClass(status: ScannerMemberStatus): string {
  switch (status) {
    case "pending":
      return "badge-warning";
    case "active":
      return "badge-success";
    case "removed":
      return "badge-ghost";
    default: {
      const _never: never = status;
      return _never;
    }
  }
}

function memberStatus(member: ScannerMember): ScannerMemberStatus {
  if (member.status === "pending" || member.status === "active" || member.status === "removed") {
    return member.status;
  }
  return scannerMemberStatus({
    user_id: member.user_id,
    revoked_at: member.revoked_at,
  });
}

export default function DoorTeamSection({ eventId }: DoorTeamSectionProps) {
  const [members, setMembers] = useState<ScannerMember[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const scanPath = scanReturnPath(eventId);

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
        setError("Not signed in");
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

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const token = await getAccessToken();
      if (!token) {
        setError("Not signed in");
        return;
      }

      const res = await fetch(`/api/events/${eventId}/scanner-members`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Failed to add member");
        return;
      }

      setEmail("");
      setMessage(
        "Scanner access saved. They get access when they sign in with this email (Google or password)."
      );
      await loadMembers();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (memberId: string) => {
    setError(null);
    setMessage(null);

    const token = await getAccessToken();
    if (!token) {
      setError("Not signed in");
      return;
    }

    const res = await fetch(`/api/events/${eventId}/scanner-members/${memberId}`, {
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

  const copyScanLink = async () => {
    const url = `${window.location.origin}${scanPath}`;
    try {
      await navigator.clipboard.writeText(url);
      setError(null);
      setMessage("Scanner link copied.");
    } catch {
      setError(null);
      setMessage(url);
    }
  };

  return (
    <div className="card card-border bg-base-100 shadow-md mt-10">
      <div className="card-body">
        <h2 className="card-title text-base-content">
          <UserGroupIcon className="h-6 w-6 text-primary" />
          Door team (scanner access)
        </h2>
        <p className="!grow-0 text-sm text-base-content/70">
          Add people by email. They sign in at the scanner link with Google or a password. Access is
          only for this event, and only after that email is verified. Removing someone takes effect
          on their next scan.
        </p>

        <button
          type="button"
          onClick={() => {
            void copyScanLink();
          }}
          className="btn btn-outline btn-sm self-start"
        >
          <ClipboardDocumentIcon className="h-5 w-5" />
          Copy scanner link
        </button>

        <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="volunteer@example.com"
            className="input w-full"
            required
            disabled={submitting}
            aria-label="Scanner email"
          />
          <button
            type="submit"
            disabled={submitting || !email.trim()}
            className="btn btn-primary"
          >
            {submitting ? "Adding…" : "Add scanner"}
          </button>
        </form>

        {error && (
          <div role="alert" className="alert alert-soft alert-error">
            <span>{error}</span>
          </div>
        )}
        {message && (
          <div role="status" className="alert alert-soft alert-success">
            <span>{message}</span>
          </div>
        )}

        {loading ? (
          <p className="!grow-0 text-sm text-base-content/70">Loading door team…</p>
        ) : members.length === 0 ? (
          <p className="!grow-0 text-sm text-base-content/70">No scanner access granted yet.</p>
        ) : (
          <ul className="list">
            {members.map((member) => {
              const status = memberStatus(member);
              return (
                <li key={member.id} className="list-row items-center">
                  <div className="list-col-grow">
                    <p className="font-medium text-base-content">{member.invited_email}</p>
                    <span className={`badge badge-sm mt-1 ${statusBadgeClass(status)}`}>
                      {scannerMemberStatusLabel(status)}
                    </span>
                  </div>
                  {status !== "removed" && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(member.id)}
                      className="btn btn-ghost btn-sm btn-square text-error"
                      aria-label={`Revoke ${member.invited_email}`}
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
