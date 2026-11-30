"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { getPrivilegedRole, isStaffOrAdmin } from "@/utils/roles";
import { isSuperAdminUser } from "@/utils/superAdmin";
import { useRouter } from "next/navigation";
import Link from "next/link";
import QRScanner from "@/components/QRScanner";

type ScanTone = "success" | "warning" | "error" | "info";

function scanAlertClass(tone: ScanTone): string {
  switch (tone) {
    case "success":
      return "alert alert-soft alert-success mb-4";
    case "warning":
      return "alert alert-soft alert-warning mb-4";
    case "info":
      return "alert alert-soft alert-info mb-4";
    case "error":
      return "alert alert-soft alert-error mb-4";
    default: {
      const unexpected: never = tone;
      return unexpected;
    }
  }
}

export default function AdminDashboard() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const router = useRouter();
  const [showScanner, setShowScanner] = useState(false);
  const [scanResult, setScanResult] = useState<{ message: string; tone: ScanTone } | null>(null);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user || !isStaffOrAdmin(user)) {
        setAuthorized(false);
        setTimeout(() => router.push("/dashboard"), 2000);
        return;
      }
      setAuthorized(true);
    }
    checkAuth();
  }, [router]);

  // Get user role for conditional rendering
  const [userRole, setUserRole] = useState<string | null>(null);
  const [showUserAdmin, setShowUserAdmin] = useState(false);

  useEffect(() => {
    async function getUserRole() {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (user) {
        setUserRole(getPrivilegedRole(user));
        setShowUserAdmin(isSuperAdminUser(user));
      }
    }
    getUserRole();
  }, []);

  async function handleScan(qrValue: string) {
    setValidating(true);
    setScanResult(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      const res = await fetch("/api/validate-ticket", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ qr_code_data: qrValue }),
      });
      const data = await res.json();
      if (data.success) {
        setScanResult({
          message: `Ticket valid for: ${data.ticket.attendee_name} (${data.ticket.email})`,
          tone: "success",
        });
      } else if (data.status === "already_used") {
        const name = data.ticket?.attendee_name ?? "Unknown";
        const email = data.ticket?.email ?? "";
        setScanResult({
          message: `Already used — ${name}${email ? ` (${email})` : ""}`,
          tone: "warning",
        });
      } else if (data.status === "not_found") {
        setScanResult({ message: data.error || "Ticket not found", tone: "error" });
      } else if (data.status === "unauthorized") {
        setScanResult({ message: "You are not authorized to scan tickets", tone: "error" });
      } else {
        setScanResult({ message: data.error || "Invalid ticket", tone: "error" });
      }
    } catch {
      setScanResult({ message: "Validation error. Try again.", tone: "error" });
    }
    setValidating(false);
  }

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
    <div className="min-h-screen bg-base-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showUserAdmin && (
          <div className="mb-6 flex flex-wrap gap-3">
            <Link
              href="/dashboard/admin/sales"
              className="btn btn-primary"
            >
              Events &amp; sales
            </Link>
            <Link
              href="/dashboard/admin/users"
              className="btn btn-neutral"
            >
              Users &amp; staff
            </Link>
          </div>
        )}
        {userRole === "staff" ? (
          // Staff view - only scanner
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-8 text-base-content">Staff Ticket Scanner</h1>
            <div className="mb-8 flex flex-col items-center gap-3">
              <Link
                href="/scan"
                className="btn btn-primary"
              >
                Open door scanner
              </Link>
              <button
                className="btn btn-outline btn-primary"
                onClick={() => { setShowScanner(true); setScanResult(null); }}
              >
                Open Ticket Scanner
              </button>
            </div>
            {showScanner && (
              <QRScanner
                onScan={qrValue => { setShowScanner(false); handleScan(qrValue); }}
                onClose={() => setShowScanner(false)}
              />
            )}
            {validating && (
              <div className="mb-4 flex items-center justify-center gap-2 text-info font-semibold" role="status" aria-live="polite">
                <span className="loading loading-spinner loading-sm" aria-hidden />
                Validating ticket...
              </div>
            )}
            {scanResult && (
              <div
                className={scanAlertClass(scanResult.tone)}
                role="status"
                aria-live="polite"
              >
                {scanResult.message}
              </div>
            )}
          </div>
        ) : (
          <>
            <h1 className="text-4xl font-bold mb-4 text-base-content">Admin</h1>
            <div className="flex flex-wrap gap-3 mb-8">
              <Link
                href="/dashboard/admin/invoices"
                className="btn btn-neutral"
              >
                Organizer invoices
              </Link>
              <Link
                href="/scan"
                className="btn btn-primary"
              >
                Door scanner
              </Link>
              <button
                className="btn btn-outline btn-primary"
                onClick={() => { setShowScanner(true); setScanResult(null); }}
              >
                Open Ticket Scanner
              </button>
            </div>
            {showScanner && (
              <QRScanner
                onScan={qrValue => { setShowScanner(false); handleScan(qrValue); }}
                onClose={() => setShowScanner(false)}
              />
            )}
            {validating && (
              <div className="mb-4 flex items-center gap-2 text-info font-semibold" role="status" aria-live="polite">
                <span className="loading loading-spinner loading-sm" aria-hidden />
                Validating ticket...
              </div>
            )}
            {scanResult && (
              <div
                className={scanAlertClass(scanResult.tone)}
                role="status"
                aria-live="polite"
              >
                {scanResult.message}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
