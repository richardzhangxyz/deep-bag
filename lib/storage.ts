"use client";
import { AVATARS, JERSEY_COLORS, type Profile } from "@/src/shared/protocol";

const PROFILE_KEY = "deepbag.profile.v1";
const TOKEN_KEY = (code: string) => `deepbag.token.${code.toUpperCase()}`;
const SETTINGS_KEY = "deepbag.settings.v1";

export function defaultProfile(): Profile {
  return {
    nickname: "",
    jerseyColor: JERSEY_COLORS[Math.floor(Math.random() * 8)],
    jerseyNumber: Math.floor(Math.random() * 99) + 1,
    avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
  };
}

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {}
}

export function loadToken(code: string): string | undefined {
  try {
    return localStorage.getItem(TOKEN_KEY(code)) ?? undefined;
  } catch {
    return undefined;
  }
}

export function saveToken(code: string, token: string) {
  try {
    localStorage.setItem(TOKEN_KEY(code), token);
  } catch {}
}

export interface Settings {
  muted: boolean;
  reducedMotion: boolean;
  lowGraphics: boolean;
  /** Background music (sound effects follow the mute button). */
  music: boolean;
}

export function loadSettings(): Settings {
  const prefersReduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { muted: false, reducedMotion: !!prefersReduced, lowGraphics: false, music: true, ...JSON.parse(raw) };
  } catch {}
  return { muted: false, reducedMotion: !!prefersReduced, lowGraphics: false, music: true };
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {}
}
