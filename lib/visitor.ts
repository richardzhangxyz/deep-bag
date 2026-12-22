"use client";

const KEY = "deepbag.visitor.v1";
let memo: string | null = null;

/** Random id for this browser, used only to count unique people. */
export function visitorId(): string {
  if (memo) return memo;
  try {
    memo = localStorage.getItem(KEY);
  } catch {}
  if (!memo) {
    memo = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      localStorage.setItem(KEY, memo);
    } catch {}
  }
  return memo;
}
