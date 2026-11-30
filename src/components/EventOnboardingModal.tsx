"use client";

import { useEffect, useState } from "react";
import { CheckIcon, LinkIcon, ShareIcon, XMarkIcon } from "@heroicons/react/24/outline";
import ScannerAppLink from "@/components/ScannerAppLink";
import CopyToast, { useCopyToast } from "@/components/CopyToast";
import TikitiWordmark from "@/components/TikitiWordmark";
import { ORGANIZER_COPY } from "@/constants/organizerCopy";
import { patchEventChecklist } from "@/utils/eventChecklist";
import { getEventShareUrl } from "@/utils/eventShare";

type EventOnboardingModalProps = {
  eventId: string;
  eventTitle: string;
  open: boolean;
  onClose: () => void;
  onFinished: () => void;
};

export default function EventOnboardingModal({
  eventId,
  eventTitle,
  open,
  onClose,
  onFinished,
}: EventOnboardingModalProps) {
  const copy = ORGANIZER_COPY.onboarding;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [copied, setCopied] = useState(false);
  const { message, showToast } = useCopyToast();
  const url = getEventShareUrl(eventId);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      patchEventChecklist(eventId, { shareDone: true });
      showToast(ORGANIZER_COPY.toasts.linkCopied);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this event link:", url);
    }
  };

  const shareLink = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: eventTitle, url });
        patchEventChecklist(eventId, { shareDone: true });
        setStep(2);
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    await copyLink();
    setStep(2);
  };

  const markScannerDone = () => {
    patchEventChecklist(eventId, { scannerDone: true });
    showToast(ORGANIZER_COPY.toasts.scannerTipSaved);
    setStep(3);
  };

  return (
    <div className="modal modal-open modal-bottom sm:modal-middle">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        className="modal-box p-0"
      >
        <div className="flex items-center justify-between border-b border-base-300 bg-base-200 px-5 py-4">
          <TikitiWordmark />
          <div className="flex items-center gap-3">
            <p className="badge badge-primary badge-soft">{step} / 3</p>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-circle btn-ghost"
              aria-label="Dismiss"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 id="onboarding-title" className="text-2xl font-bold text-base-content">
                {copy.step1Title}
              </h2>
              <p className="text-base-content/70">{copy.step1Body}</p>
              <p className="text-sm font-medium text-base-content">{eventTitle}</p>
              <div className="flex items-center gap-2 rounded-box border border-base-300 bg-base-200 px-3 py-2">
                <p className="flex-1 truncate text-xs text-base-content/70">{url}</p>
                <button
                  type="button"
                  onClick={copyLink}
                  className="btn btn-ghost btn-sm text-secondary"
                >
                  {copied ? <CheckIcon className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />}
                  {copied ? copy.copiedCta : copy.copyCta}
                </button>
              </div>
              <p className="text-xs text-base-content/70">{copy.checklistShareHelper}</p>
              <button
                type="button"
                onClick={shareLink}
                className="btn btn-primary btn-block"
              >
                <ShareIcon className="h-5 w-5" aria-hidden />
                {copy.shareEventCta}
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-wide text-secondary">{copy.step2Title}</p>
              <h2 id="onboarding-title" className="text-2xl font-bold text-base-content">
                {copy.getScannerCta}
              </h2>
              <p className="text-base-content/70">{ORGANIZER_COPY.empty.scannerNotConnected}</p>
              <p className="text-sm text-base-content/70">{copy.step2Body}</p>
              <p className="text-sm text-base-content/70">{copy.scannerTestHelper}</p>
              <ScannerAppLink
                className="w-full"
                onClick={() => patchEventChecklist(eventId, { scannerDone: true })}
              />
              <button
                type="button"
                onClick={markScannerDone}
                className="btn btn-outline btn-block"
              >
                {copy.laterCta}
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 id="onboarding-title" className="text-2xl font-bold text-base-content">
                {copy.step3Title}
              </h2>
              <p className="leading-relaxed text-base-content/70">{copy.step3Body}</p>
              <p className="alert alert-soft alert-success text-sm font-semibold">
                {copy.faceValueCallout}
              </p>
              <a
                href="/faq#invoices"
                className="link link-hover inline-block text-sm font-semibold text-secondary"
              >
                {copy.howInvoicesWork}
              </a>
              <button
                type="button"
                onClick={onFinished}
                className="btn btn-primary btn-block"
              >
                {copy.gotItCta}
              </button>
            </div>
          )}
        </div>
      </div>
      <CopyToast message={message} />
    </div>
  );
}
