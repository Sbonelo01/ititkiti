import Image from "next/image";
import {
  SCAN_DENIED_HOME_HREF,
  SCAN_DENIED_HOME_LABEL,
  SCAN_DENIED_SWITCH_LABEL,
  SCAN_DENIED_TITLE,
  scanDeniedBody,
} from "@/constants/scanCopy";

type ScanDeniedProps = {
  email: string | null;
  hasEvent: boolean;
  onUseDifferentEmail: () => void;
};

export default function ScanDenied({ email, hasEvent, onUseDifferentEmail }: ScanDeniedProps) {
  const body = scanDeniedBody(hasEvent);
  const [beforeDoorTeam, afterDoorTeam] = body.split("Door team");

  return (
    <div className="on-dark fixed inset-0 z-[80] flex items-center justify-center bg-neutral px-6 text-center text-white">
      <div className="max-w-sm">
        <Image
          src="/tikiti-wordmark-on-black.png"
          alt="tikiti."
          width={120}
          height={40}
          className="mx-auto mb-6 h-10 w-auto"
        />
        <h1 className="text-2xl font-bold">{SCAN_DENIED_TITLE}</h1>
        {email ? (
          <p className="mt-3 rounded-2xl bg-white/10 px-3 py-2 text-sm ring-1 ring-white/15">
            Signed in as
            <b className="mt-1 block break-all">{email}</b>
          </p>
        ) : null}
        <p className="mt-4 text-white/80">
          {beforeDoorTeam}
          <b className="text-white">Door team</b>
          {afterDoorTeam}
        </p>
        <button
          type="button"
          onClick={onUseDifferentEmail}
          className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-white px-5 font-bold text-[#166534]"
        >
          {SCAN_DENIED_SWITCH_LABEL}
        </button>
        <a
          href={SCAN_DENIED_HOME_HREF}
          className="mt-3 inline-block text-sm font-semibold text-[#22C55E] underline"
        >
          {SCAN_DENIED_HOME_LABEL}
        </a>
      </div>
    </div>
  );
}
