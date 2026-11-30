"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useCopyToast(durationMs = 2800) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const showToast = useCallback(
    (next: string) => {
      clearTimer();
      setMessage(next);
      timerRef.current = window.setTimeout(() => {
        setMessage(null);
        timerRef.current = null;
      }, durationMs);
    },
    [clearTimer, durationMs]
  );

  useEffect(() => () => clearTimer(), [clearTimer]);

  return { message, showToast };
}

export default function CopyToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="toast toast-center z-[100] bottom-24 md:bottom-4" role="status">
      <div className="alert alert-success shadow-lg">
        <span>{message}</span>
      </div>
    </div>
  );
}
