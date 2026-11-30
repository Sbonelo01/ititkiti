"use client";

import { useCallback, useEffect, useState } from "react";
import { UserGroupIcon, TrashIcon } from "@heroicons/react/24/outline";
import { supabase } from "@/utils/supabaseClient";

interface ScannerMember {
  id: string;
  invited_email: string;
  user_id: string | null;
  created_at: string;
}

interface DoorTeamSectionProps {
  eventId: string;
}

export default function DoorTeamSection({ eventId }: DoorTeamSectionProps) {
  const [members, setMembers] = useState<ScannerMember[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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
      setMessage("Scanner access added. They can sign in at scan.tikiti.fun with their Tikiti account.");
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

  return (
    <div className="card card-border bg-base-100 shadow-md mt-10">
      <div className="card-body">
        <h2 className="card-title text-base-content">
          <UserGroupIcon className="h-6 w-6 text-primary" />
          Door team (scanner access)
        </h2>
        <p className="!grow-0 text-sm text-base-content/70">
          Invite people to scan tickets for this event at scan.tikiti.fun. They sign in with their Tikiti
          account (any role). Access is limited to this event only.
        </p>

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
            {members.map((member) => (
              <li key={member.id} className="list-row items-center">
                <div className="list-col-grow">
                  <p className="font-medium text-base-content">{member.invited_email}</p>
                  <p className="text-xs text-base-content/70">
                    {member.user_id
                      ? "Signed in with this email"
                      : "Waiting for them to sign in with this email"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevoke(member.id)}
                  className="btn btn-ghost btn-sm btn-square text-error"
                  aria-label={`Revoke ${member.invited_email}`}
                >
                  <TrashIcon className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
