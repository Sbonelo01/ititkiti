"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { supabase } from "@/utils/supabaseClient";
import { isSuperAdminUser } from "@/utils/superAdmin";
import {
  searchAdminUsers,
  updateAdminUserRole,
  type AdminUserView,
} from "@/utils/adminUsersApi";
import { ASSIGNABLE_ROLES, type AssignableRole } from "@/utils/roles";

const ROLE_LABELS: Record<AssignableRole, string> = {
  clear: "Clear (attendee)",
  organizer: "Organizer",
  staff: "Staff",
  admin: "Admin",
};

export default function SuperAdminUsersPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [emailQuery, setEmailQuery] = useState("");
  const [users, setUsers] = useState<AdminUserView[]>([]);
  const [draftRoles, setDraftRoles] = useState<Record<string, AssignableRole>>({});
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [addingStaff, setAddingStaff] = useState(false);
  const [toast, setToast] = useState<{ tone: "success" | "error"; message: string } | null>(
    null
  );

  useEffect(() => {
    async function checkAuth() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user || !isSuperAdminUser(session.user)) {
        setAuthorized(false);
        setTimeout(() => router.push("/dashboard"), 2000);
        return;
      }
      setAuthorized(true);
    }
    checkAuth();
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const showToast = (tone: "success" | "error", message: string) => {
    setToast({ tone, message });
  };

  const applyUsers = (next: AdminUserView[]) => {
    setUsers(next);
    setDraftRoles(Object.fromEntries(next.map((user) => [user.id, user.role])));
  };

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      applyUsers(await searchAdminUsers(emailQuery));
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (user: AdminUserView) => {
    const role = draftRoles[user.id] ?? user.role;
    setSavingId(user.id);
    try {
      const updated = await updateAdminUserRole(user.email, role);
      applyUsers(users.map((row) => (row.id === updated.id ? updated : row)));
      showToast("success", `${updated.email} is now ${ROLE_LABELS[updated.role]}`);
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Update failed");
    } finally {
      setSavingId(null);
    }
  };

  const handleAddStaff = async () => {
    setAddingStaff(true);
    try {
      const updated = await updateAdminUserRole(emailQuery, "staff");
      const existing = users.some((row) => row.id === updated.id);
      applyUsers(existing ? users.map((row) => (row.id === updated.id ? updated : row)) : [updated, ...users]);
      showToast("success", `${updated.email} is now staff`);
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Could not add staff");
    } finally {
      setAddingStaff(false);
    }
  };

  if (authorized === false) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="card card-border bg-base-100 shadow-md">
          <div className="card-body text-center [&_p]:grow-0">
            <h2 className="text-2xl font-bold text-base-content mb-4">Unauthorized</h2>
            <p className="text-base-content/70 mb-4">You do not have permission to view this page.</p>
            <p className="text-base-content/70 text-sm">Redirecting to dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (authorized !== true) {
    return null;
  }

  return (
    <div className="min-h-screen bg-base-200 pb-24 md:pb-8">
      <div className="bg-neutral text-neutral-content px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <Link
            href="/dashboard/admin"
            className="inline-flex items-center gap-1 text-neutral-content/70 hover:text-neutral-content text-sm mb-4"
          >
            <ArrowLeftIcon className="h-4 w-4" aria-hidden />
            Admin
          </Link>
          <h1 className="text-2xl font-bold">Users &amp; staff</h1>
          <p className="text-neutral-content/70 text-sm mt-1">
            Search an existing account by email, then set organizer, staff, or admin.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {toast && (
          <div
            role={toast.tone === "error" ? "alert" : "status"}
            className={`alert alert-soft mb-6 ${
              toast.tone === "success" ? "alert-success" : "alert-error"
            }`}
          >
            {toast.message}
          </div>
        )}

        <form onSubmit={handleSearch} className="card card-border bg-base-100 shadow-md mb-8">
          <div className="card-body flex flex-col sm:flex-row gap-3">
            <label className="label sr-only" htmlFor="admin-user-email">
              Email
            </label>
            <input
              id="admin-user-email"
              type="email"
              required
              value={emailQuery}
              onChange={(e) => setEmailQuery(e.target.value)}
              placeholder="user@example.com"
              className="input w-full flex-1"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn btn-neutral"
            >
              {loading && <span className="loading loading-spinner loading-xs" aria-hidden />}
              {loading ? "Searching…" : "Search"}
            </button>
            <button
              type="button"
              disabled={addingStaff || !emailQuery.trim()}
              onClick={handleAddStaff}
              className="btn btn-primary"
            >
              {addingStaff && <span className="loading loading-spinner loading-xs" aria-hidden />}
              {addingStaff ? "Adding…" : "Add as staff"}
            </button>
          </div>
        </form>

        {!loading && users.length === 0 && (
          <p className="text-base-content/70 text-sm">Search for a signed-up user to change their role.</p>
        )}

        {users.length > 0 && (
          <div className="card card-border bg-base-100 shadow-md">
            <div className="overflow-x-auto">
              <table className="table table-zebra">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Current role</th>
                    <th>Set role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td className="font-medium text-base-content">{user.email}</td>
                      <td>{ROLE_LABELS[user.role]}</td>
                      <td>
                        <select
                          value={draftRoles[user.id] ?? user.role}
                          onChange={(e) =>
                            setDraftRoles((prev) => ({
                              ...prev,
                              [user.id]: e.target.value as AssignableRole,
                            }))
                          }
                          className="select w-full"
                        >
                          {ASSIGNABLE_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={savingId === user.id}
                          onClick={() => handleSave(user)}
                          className="btn btn-ghost btn-sm text-primary"
                        >
                          {savingId === user.id && (
                            <span className="loading loading-spinner loading-xs" aria-hidden />
                          )}
                          {savingId === user.id ? "Saving…" : "Save"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
