"use client";

import { useEffect, useState } from "react";
import { BuildingOfficeIcon } from "@heroicons/react/24/outline";
import {
  publicOrganizerCardFromParts,
  telHref,
  type PublicOrganizerCard,
} from "@/lib/events/publicOrganizer";
import { formatSouthAfricanPhone, normalizeSouthAfricanPhone } from "@/lib/events/contactPhone";

type OrganizedBySectionProps = {
  organizer: PublicOrganizerCard | null;
  eventContactPhone?: string | null;
};

export default function OrganizedBySection({
  organizer,
  eventContactPhone = null,
}: OrganizedBySectionProps) {
  const card = organizer ? publicOrganizerCardFromParts(organizer) : null;
  const [logoFailed, setLogoFailed] = useState(false);
  const eventPhone = eventContactPhone ? normalizeSouthAfricanPhone(eventContactPhone) : null;
  const eventPhoneHref = eventPhone ? telHref(eventPhone) : null;

  useEffect(() => {
    setLogoFailed(false);
  }, [organizer?.logoUrl]);

  if (!card && !eventPhoneHref) return null;

  const logoUrl = card?.logoUrl;
  const phoneHref = card?.publicPhone ? telHref(card.publicPhone) : null;

  return (
    <section
      aria-labelledby="organised-by-heading"
      className="card card-border bg-base-100 shadow-md"
    >
      <div className="card-body p-4 sm:p-5">
        <div className="flex items-start gap-3 min-w-0">
          {logoUrl && !logoFailed ? (
            // Public logos are arbitrary http(s) URLs, outside next/image remotePatterns.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded-xl object-cover border border-base-300 bg-base-200"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BuildingOfficeIcon className="h-6 w-6" aria-hidden />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2
              id="organised-by-heading"
              className="text-xs font-semibold uppercase tracking-wide text-primary"
            >
              Organised by
            </h2>
            {card ? (
              <p className="mt-0.5 text-base sm:text-lg font-semibold text-base-content break-words">
                {card.displayName}
              </p>
            ) : (
              <p className="mt-0.5 text-base sm:text-lg font-semibold text-base-content break-words">
                Event contact
              </p>
            )}
            {card?.bio ? (
              <p className="mt-2 text-sm leading-relaxed text-base-content/70 whitespace-pre-wrap break-words">
                {card.bio}
              </p>
            ) : null}
            {card?.websiteUrl || card?.publicEmail || phoneHref || eventPhoneHref ? (
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {card?.websiteUrl ? (
                  <li className="min-w-0">
                    <a
                      href={card.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-primary hover:text-secondary underline decoration-primary/30 underline-offset-2 break-all"
                    >
                      {card.websiteUrl}
                    </a>
                  </li>
                ) : null}
                {card?.publicEmail ? (
                  <li className="min-w-0">
                    <a
                      href={`mailto:${encodeURIComponent(card.publicEmail)}`}
                      className="font-medium text-base-content hover:text-primary break-all"
                    >
                      {card.publicEmail}
                    </a>
                  </li>
                ) : null}
                {phoneHref ? (
                  <li className="min-w-0">
                    <a
                      href={phoneHref}
                      className="font-medium text-base-content hover:text-primary break-words"
                    >
                      {card?.publicPhone}
                    </a>
                  </li>
                ) : null}
                {eventPhoneHref && eventPhone ? (
                  <li className="min-w-0">
                    <a
                      href={eventPhoneHref}
                      className="font-medium text-base-content hover:text-primary break-words"
                    >
                      <span className="text-base-content/60">Event contact </span>
                      {formatSouthAfricanPhone(eventPhone)}
                    </a>
                  </li>
                ) : null}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
