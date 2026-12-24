"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";

/** Reloads the page's data now and then, while the answer comes from outside (a file being read). */
export function Refresh({ seconds = 4 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);
  return null;
}
