"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  PUSH_CHANGE_EVENT,
  PUSH_PREFERENCE_KEY,
} from "@/services/serviceChatNotifications";

const CONSENT_COOKIE = "ayokah_analytics_consent";
const CONSENT_CHANGE_EVENT = "ayokah:consent-change";
const VISITED_PATHS_KEY = "ayokah:engagement-visited-paths";
const PROMPT_STATE_EVENT = "ayokah:engagement-prompt-change";
const INSTALL_PROMPT_HANDLED_KEY = "ayokah:pwa-install-handled";
const INSTALL_PROMPT_COOLDOWN_MS = 7 * 20 * 60 * 60 * 1000;

export function markPwaInstallPromptHandled() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(INSTALL_PROMPT_HANDLED_KEY, String(Date.now()));
  window.dispatchEvent(new Event(PROMPT_STATE_EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, callback);
  window.addEventListener(PROMPT_STATE_EVENT, callback);
  window.addEventListener(PUSH_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
    window.removeEventListener(PROMPT_STATE_EVENT, callback);
    window.removeEventListener(PUSH_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function hasPrivacyChoice() {
  return document.cookie
    .split("; ")
    .some(
      (cookie) =>
        cookie === `${CONSENT_COOKIE}=accepted` ||
        cookie === `${CONSENT_COOKIE}=rejected`,
    );
}

function visitedPaths() {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(VISITED_PATHS_KEY) ?? "[]",
    );
    return Array.isArray(parsed)
      ? parsed.filter((path): path is string => typeof path === "string")
      : [];
  } catch {
    return [];
  }
}

function wasInstallPromptHandled() {
  const handledAt = Number(
    window.localStorage.getItem(INSTALL_PROMPT_HANDLED_KEY) ?? 0,
  );
  return (
    Number.isFinite(handledAt) &&
    handledAt > 0 &&
    Date.now() - handledAt < INSTALL_PROMPT_COOLDOWN_MS
  );
}

function snapshot() {
  return JSON.stringify({
    privacyChosen: hasPrivacyChoice(),
    visits: visitedPaths(),
    notificationPreference:
      window.localStorage.getItem(PUSH_PREFERENCE_KEY),
    installHandled: wasInstallPromptHandled(),
  });
}

export function useEngagementPromptState(pathname: string) {
  const state = useSyncExternalStore(subscribe, snapshot, () => "{}");

  useEffect(() => {
    const paths = visitedPaths();
    if (paths.includes(pathname)) return;
    window.localStorage.setItem(
      VISITED_PATHS_KEY,
      JSON.stringify([...paths, pathname].slice(-20)),
    );
    window.dispatchEvent(new Event(PROMPT_STATE_EVENT));
  }, [pathname]);

  const parsed = JSON.parse(state) as {
    privacyChosen?: boolean;
    visits?: string[];
    notificationPreference?: string | null;
    installHandled?: boolean;
  };
  const visitCount = parsed.visits?.length ?? 0;
  const privacyChosen = Boolean(parsed.privacyChosen);
  const installHandled = Boolean(parsed.installHandled);

  return {
    visitCount,
    privacyChosen,
    installReady: privacyChosen && visitCount >= 3 && !installHandled,
    notificationReady: privacyChosen && visitCount >= 4 && installHandled,
  };
}
