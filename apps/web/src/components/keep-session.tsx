"use client";

import { useEffect } from "react";

const EVERY = 9 * 60_000;
const KEY = "vitrin.renewed";

/**
 * The access token lasts 15 minutes and is renewed when a page opens. Someone writing in the editor opens no page, so
 * the open page renews it itself. One tab does it for all of them, because Core changes the refresh token each time.
 */
export function KeepSession() {
  useEffect(() => {
    const opened = Date.now();
    const renew = () =>
      navigator.locks?.request("vitrin-session", { ifAvailable: true }, async (lock) => {
        const last = Math.max(opened, Number(localStorage.getItem(KEY) ?? 0));
        if (!lock || Date.now() - last < EVERY) return;
        localStorage.setItem(KEY, String(Date.now()));
        await fetch(`/api/auth/refresh?returnTo=${encodeURIComponent("/api/healthz")}`, { cache: "no-store" }).catch(() => undefined);
      });
    const timer = setInterval(() => void renew(), 60_000);
    return () => clearInterval(timer);
  }, []);
  return null;
}
