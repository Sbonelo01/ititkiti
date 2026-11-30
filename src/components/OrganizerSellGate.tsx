"use client";

import { useState } from "react";
import Link from "next/link";
import { User } from "@supabase/supabase-js";
import {
  CalendarDaysIcon,
  QrCodeIcon,
  TicketIcon,
  BuildingOfficeIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { supabase } from "@/utils/supabaseClient";
import { sanitizeProductRole } from "@/utils/roles";
import { CtaButton } from "@/components/ui/CtaButton";

type OrganizerSellGateProps = {
  user: User;
  onUpgraded: () => void;
};

export default function OrganizerSellGate({ user, onUpgraded }: OrganizerSellGateProps) {
  const meta = user.user_metadata ?? {};
  const [companyName, setCompanyName] = useState(
    (meta.company_name as string | undefined) ?? ""
  );
  const [name, setName] = useState((meta.name as string | undefined) ?? "");
  const [surname, setSurname] = useState((meta.surname as string | undefined) ?? "");
  const [cellphone, setCellphone] = useState((meta.cellphone as string | undefined) ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!companyName.trim() || !name.trim() || !cellphone.trim()) {
      setError("Please fill in your name, phone number, and company or event name.");
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          role: sanitizeProductRole("organizer"),
          name: name.trim(),
          surname: surname.trim() || undefined,
          company_name: companyName.trim(),
          cellphone: cellphone.trim(),
        },
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      await supabase.auth.refreshSession();
      onUpgraded();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 pb-24 md:pb-8">
      <section className="bg-primary px-4 py-8 text-primary-content sm:py-10">
        <div className="mx-auto max-w-lg">
          <Link
            href="/dashboard"
            className="btn btn-ghost btn-sm mb-6 touch-target text-primary-content"
          >
            <ArrowLeftIcon className="h-4 w-4" aria-hidden />
            Back to dashboard
          </Link>
          <h1 className="text-2xl font-bold leading-tight text-primary-content sm:text-3xl">
            Ready to sell tickets?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-primary-content/80 sm:text-base">
            You&apos;re signed in as a ticket buyer. Enable organizer tools on this account to
            list events — your purchased tickets stay right where they are.
          </p>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-4 max-w-lg space-y-5 px-4 sm:px-6">
        <ul className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: CalendarDaysIcon, label: "List events in minutes" },
            { icon: QrCodeIcon, label: "Paperless QR tickets" },
            { icon: TicketIcon, label: "Track sales live" },
          ].map(({ icon: Icon, label }) => (
            <li key={label} className="card card-border bg-base-100 shadow-md">
              <div className="card-body flex-row items-center gap-3 p-3 text-sm text-base-content sm:flex-col sm:text-center">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                {label}
              </div>
            </li>
          ))}
        </ul>

        <div className="card card-border bg-base-100 shadow-md">
          <div className="border-b border-base-300 bg-base-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <BuildingOfficeIcon className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="font-bold text-base-content">Organizer details</h2>
            </div>
            <p className="mt-1 text-sm text-base-content/70">
              One quick step — then you can publish your first event.
            </p>
          </div>

          <form onSubmit={handleUpgrade} className="space-y-4 p-5">
            {error && (
              <div className="alert alert-soft alert-error" role="alert">
                <span>{error}</span>
              </div>
            )}

            <fieldset className="fieldset">
              <label htmlFor="sell-company" className="label">
                Company or event name <span className="text-error">*</span>
              </label>
              <input
                id="sell-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="input w-full"
                placeholder="e.g. Tikiti Events Co."
                required
              />
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <fieldset className="fieldset">
                <label htmlFor="sell-name" className="label">
                  Your first name <span className="text-error">*</span>
                </label>
                <input
                  id="sell-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input w-full"
                  required
                />
              </fieldset>
              <fieldset className="fieldset">
                <label htmlFor="sell-surname" className="label">
                  Surname
                </label>
                <input
                  id="sell-surname"
                  type="text"
                  value={surname}
                  onChange={(e) => setSurname(e.target.value)}
                  className="input w-full"
                />
              </fieldset>
            </div>

            <fieldset className="fieldset">
              <label htmlFor="sell-phone" className="label">
                Cellphone <span className="text-error">*</span>
              </label>
              <input
                id="sell-phone"
                type="tel"
                value={cellphone}
                onChange={(e) => setCellphone(e.target.value)}
                className="input w-full"
                placeholder="082 123 4567"
                required
              />
            </fieldset>

            <p className="text-xs leading-relaxed text-base-content/70">
              Signed in as <span className="font-medium text-base-content">{user.email}</span>.
              You&apos;ll keep buying tickets and selling from the same account.
            </p>

            <CtaButton
              type="submit"
              disabled={loading}
              variant="primary"
              className="w-full py-3.5 text-base font-bold gap-2"
            >
              {loading ? (
                "Enabling selling…"
              ) : (
                <>
                  <CheckCircleIcon className="h-5 w-5" aria-hidden />
                  Enable selling & continue
                </>
              )}
            </CtaButton>
          </form>
        </div>

        <p className="pb-4 text-center text-sm text-base-content/70">
          Not ready yet?{" "}
          <Link href="/events" className="link link-hover font-semibold text-secondary">
            Browse events to buy tickets
          </Link>
        </p>
      </div>
    </div>
  );
}
