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

function snapshot() {
  return JSON.stringify({
    privacyChosen: hasPrivacyChoice(),
    visits: visitedPaths(),
    notificationPreference:
      window.localStorage.getItem(PUSH_PREFERENCE_KEY),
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
  };
  const visitCount = parsed.visits?.length ?? 0;
  const privacyChosen = Boolean(parsed.privacyChosen);
  const notificationHandled =
    parsed.notificationPreference === "enabled" ||
    parsed.notificationPreference === "dismissed";

  return {
    visitCount,
    privacyChosen,
    notificationReady: privacyChosen && visitCount >= 3,
    installReady: privacyChosen && visitCount >= 4 && notificationHandled,
  };
}
