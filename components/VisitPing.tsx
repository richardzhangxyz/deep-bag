"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { visitorId } from "@/lib/visitor";

const pageFor = (p: string) => (p === "/" ? "home" : p === "/learn" ? "learn" : p.startsWith("/learn/") ? "lesson" : p.startsWith("/r/") ? "room" : null);

/** Counts a page visit for the private stats page. */
export function VisitPing() {
  const path = usePathname();
  const last = useRef<string | null>(null);
  useEffect(() => {
    const page = pageFor(path);
    if (!page || page === last.current) return;
    const first = last.current === null;
    last.current = page;
    void fetch("/api/visit", {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitor: visitorId(), page, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ref: first ? document.referrer.slice(0, 500) : "" }),
    }).catch(() => {});
  }, [path]);
  return null;
}
