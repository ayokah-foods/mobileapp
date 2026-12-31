"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { apiClient } from "@/lib/api";
import {
  getServerConsentServerSnapshot,
  getServerConsentSnapshot,
  subscribeToServerConsent,
} from "./visitorConsentSync";

const CONSENT_COOKIE = "ayokah_analytics_consent";
const CONSENT_CHANGE_EVENT = "ayokah:consent-change";
const FLUSH_INTERVAL_MS = 20_000;
const MAX_BATCH_EVENTS = 50;

interface VisitorEvent {
  path: string;
  page_title?: string | null;
  referrer_path?: string | null;
  referral_source?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  duration_ms: number;
  new_visit: boolean;
  timezone?: string | null;
}

const eventQueue: VisitorEvent[] = [];

async function flushWithAxios() {
  if (!eventQueue.length) return;
  const events = eventQueue.splice(0, MAX_BATCH_EVENTS);
  try {
    await apiClient.post(
      "/visitors/page-view-batch",
      { events },
      { withCredentials: true },
    );
  } catch (error) {
    eventQueue.unshift(...events);
    console.error("Could not record visitor page batch.", error);
  }
}

function flushWithBeacon() {
  if (!eventQueue.length || !navigator.sendBeacon) return;
  const events = eventQueue.splice(0, MAX_BATCH_EVENTS);
  const accepted = navigator.sendBeacon(
    "/api/visitors/page-view-batch",
    new Blob([JSON.stringify({ events })], {
      type: "application/json",
    }),
  );
  if (!accepted) eventQueue.unshift(...events);
}

function hasAnalyticsConsent() {
  return document.cookie
    .split("; ")
    .some((cookie) => cookie === `${CONSENT_COOKIE}=accepted`);
}

function isLikelyAutomation() {
  const webdriver = "webdriver" in navigator && Boolean(navigator.webdriver);
  const userAgent = navigator.userAgent.toLowerCase();
  return (
    webdriver ||
    /headless|bot|crawler|spider|lighthouse|pagespeed|playwright|puppeteer|selenium/.test(
      userAgent,
    )
  );
}

function subscribeToConsent(callback: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, callback);
  return () => window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
}

export function VisitorRouteTracker() {
  const pathname = usePathname();
  const consented = useSyncExternalStore(
    subscribeToConsent,
    hasAnalyticsConsent,
    () => false,
  );
  const serverConsented = useSyncExternalStore(
    subscribeToServerConsent,
    getServerConsentSnapshot,
    getServerConsentServerSnapshot,
  );
  const previousPath = useRef<string | null>(null);
  const activePath = useRef<string | null>(null);
  const enteredAt = useRef(0);

  useEffect(() => {
    if (!consented || !serverConsented || isLikelyAutomation()) return;

    const intervalId = window.setInterval(
      () => void flushWithAxios(),
      FLUSH_INTERVAL_MS,
    );
    const handlePageHide = () => flushWithBeacon();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushWithBeacon();
    };
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [consented, serverConsented]);

  useEffect(() => {
    if (!consented || !serverConsented || isLikelyAutomation()) return;

    activePath.current = pathname;
    enteredAt.current = performance.now();
    const titleTimer = window.setTimeout(() => {
      const search = new URLSearchParams(window.location.search);
      let referralSource: string | null = null;
      if (document.referrer) {
        try {
          const referrer = new URL(document.referrer);
          if (referrer.origin !== window.location.origin) {
            referralSource = referrer.hostname.slice(0, 255);
          }
        } catch {
          referralSource = null;
        }
      }
      eventQueue.push({
            path: pathname,
            page_title: document.title.slice(0, 255),
            referrer_path: previousPath.current,
            referral_source: referralSource,
            utm_source: search.get("utm_source")?.slice(0, 100) ?? null,
            utm_medium: search.get("utm_medium")?.slice(0, 100) ?? null,
            utm_campaign: search.get("utm_campaign")?.slice(0, 150) ?? null,
            duration_ms: 0,
            new_visit: true,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          });
    }, 250);

    return () => {
      window.clearTimeout(titleTimer);
      const duration = Math.min(
        3_600_000,
        Math.max(0, Math.round(performance.now() - enteredAt.current)),
      );
      if (
        getServerConsentSnapshot() &&
        activePath.current &&
        duration > 0
      ) {
        eventQueue.push({
            path: activePath.current,
            duration_ms: duration,
            new_visit: false,
          });
      }
      previousPath.current = pathname;
      activePath.current = null;
    };
  }, [consented, pathname, serverConsented]);

  return null;
}
