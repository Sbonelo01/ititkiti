"use client";

import { useEffect, useState } from "react";
import { CheckIcon, LockClosedIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { ORGANIZER_COPY } from "@/constants/organizerCopy";
import {
  patchEventChecklist,
  readEventChecklist,
  type EventChecklistState,
} from "@/utils/eventChecklist";
import { canGenerateInvoiceForEvent } from "@/utils/eventSchedule";

type EventOnboardingChecklistProps = {
  eventId: string;
  eventDate: string;
  settlementDone: boolean;
  onShareClick?: () => void;
};

export default function EventOnboardingChecklist({
  eventId,
  eventDate,
  settlementDone,
  onShareClick,
}: EventOnboardingChecklistProps) {
  const copy = ORGANIZER_COPY.onboarding;
  const [state, setState] = useState<EventChecklistState>({
    dismissed: false,
    shareDone: false,
    scannerDone: false,
  });

  useEffect(() => {
    setState(readEventChecklist(eventId));
  }, [eventId]);

  if (state.dismissed) return null;

  const settlementUnlocked = canGenerateInvoiceForEvent(eventDate) || settlementDone;
  const items = [
    {
      id: "share" as const,
      label: copy.checklistShare,
      helper: copy.checklistShareHelper,
      done: state.shareDone,
    },
    {
      id: "scanner" as const,
      label: copy.checklistScanner,
      helper: copy.checklistScannerHelper,
      extraHelper: copy.scannerTestHelper,
      done: state.scannerDone,
    },
    {
      id: "settle" as const,
      label: copy.checklistSettle,
      helper: copy.checklistSettleHelper,
      done: settlementDone,
      locked: !settlementUnlocked,
    },
  ];
  const doneCount = items.filter((item) => item.done).length;
  const progress = Math.round((doneCount / items.length) * 100);

  const toggle = (id: "share" | "scanner") => {
    const next = patchEventChecklist(eventId, {
      shareDone: id === "share" ? !state.shareDone : state.shareDone,
      scannerDone: id === "scanner" ? !state.scannerDone : state.scannerDone,
    });
    setState(next);
    if (id === "share") onShareClick?.();
  };

  return (
    <div className="card card-border bg-base-100 shadow-md">
      <div className="card-body gap-3 p-4">
        <div className="flex items-center justify-between">
          <p className="!grow-0 text-xs font-bold uppercase tracking-wide text-secondary">{copy.checklistTitle}</p>
          <button
            type="button"
            onClick={() => setState(patchEventChecklist(eventId, { dismissed: true }))}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label={copy.checklistDismiss}
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
        <progress className="progress progress-primary w-full" value={progress} max={100} />
        <ul className="list">
          {items.map((item) => {
            const locked = "locked" in item && item.locked;
            return (
              <li key={item.id}>
                {item.id === "settle" ? (
                  <div
                    className={`flex items-start gap-2 text-sm ${
                      locked ? "text-base-content/40" : item.done ? "text-secondary" : "text-base-content"
                    }`}
                  >
                    {locked ? (
                      <LockClosedIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    ) : item.done ? (
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                    ) : (
                      <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full border border-primary/40" />
                    )}
                    <span>
                      <span className={`block ${item.done ? "line-through" : ""}`}>{item.label}</span>
                      <span className="mt-0.5 block text-xs font-normal text-base-content/70">{item.helper}</span>
                      {locked && <span className="block text-xs">({copy.checklistLocked})</span>}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggle(item.id)}
                    className="btn btn-ghost h-auto min-h-0 w-full justify-start gap-2 py-1 text-left text-sm font-normal text-base-content"
                  >
                    {item.done ? (
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                    ) : (
                      <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full border border-primary/50" />
                    )}
                    <span>
                      <span className={`block ${item.done ? "line-through text-secondary" : ""}`}>
                        {item.label}
                      </span>
                      {!item.done && (
                        <span className="mt-0.5 block text-xs font-normal text-base-content/70">{item.helper}</span>
                      )}
                      {item.id === "scanner" && !item.done && "extraHelper" in item && (
                        <span className="mt-0.5 block text-xs font-normal text-base-content/70">
                          {item.extraHelper}
                        </span>
                      )}
                    </span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
