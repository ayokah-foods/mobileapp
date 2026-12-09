"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { apiClient } from "@/lib/api";
import Link from "next/link";
import { setServerConsentAccepted } from "./visitorConsentSync";

type ConsentChoice = "accepted" | "rejected";
type SyncStatus = "idle" | "error";

const CONSENT_COOKIE = "ayokah_analytics_consent";
const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;
const CONSENT_CHANGE_EVENT = "ayokah:consent-change";

function subscribeToConsent(callback: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, callback);
  return () => window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
}

function subscribeToHydration() {
  return () => {};
}

function getHydrationSnapshot() {
  return true;
}

function getServerHydrationSnapshot() {
  return false;
}

function readConsentCookie(): ConsentChoice | null {
  const entry = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${CONSENT_COOKIE}=`));
  const value = entry?.slice(CONSENT_COOKIE.length + 1);
  return value === "accepted" || value === "rejected" ? value : null;
}

function writeConsentCookie(choice: ConsentChoice) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${choice}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
}

export function CookieConsent() {
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const choice = useSyncExternalStore(
    subscribeToConsent,
    readConsentCookie,
    () => null,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncAttempt, setSyncAttempt] = useState(0);
  const lastSyncedChoice = useRef<ConsentChoice | null>(null);
  const syncRequestId = useRef(0);
  const syncQueue = useRef<Promise<unknown>>(Promise.resolve());
  const isOpen = choice === null || settingsOpen;

  useEffect(() => {
    if (choice === null || lastSyncedChoice.current === choice) {
      return;
    }

    lastSyncedChoice.current = choice;
    const requestId = ++syncRequestId.current;
    const request = syncQueue.current.then(() =>
      choice === "accepted"
        ? apiClient.post("/visitors/consent", undefined, {
            withCredentials: true,
          })
        : apiClient.delete("/visitors/consent", { withCredentials: true }),
    );
    syncQueue.current = request.catch(() => undefined);

    void request
      .then(() => {
        if (syncRequestId.current === requestId) {
          setSyncStatus("idle");
          setServerConsentAccepted(choice === "accepted");
        }
      })
      .catch((error: unknown) => {
        if (syncRequestId.current === requestId) {
          lastSyncedChoice.current = null;
          setSyncStatus("error");
          setServerConsentAccepted(false);
          console.error(
            "Could not sync analytics consent with the server.",
            error,
          );
        }
      });
  }, [choice, syncAttempt]);

  const choose = (nextChoice: ConsentChoice) => {
    setServerConsentAccepted(false);
    lastSyncedChoice.current = null;
    writeConsentCookie(nextChoice);
    setSettingsOpen(false);
    setSyncAttempt((attempt) => attempt + 1);
  };

  const retrySync = () => {
    setServerConsentAccepted(false);
    lastSyncedChoice.current = null;
    setSyncAttempt((attempt) => attempt + 1);
  };

  if (!hydrated) return null;

  return (
    <>
      {isOpen ? (
        <section
          aria-label="Cookie preferences"
          className="ayokah-cookie-banner fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-2xl border border-border bg-background p-4 text-foreground shadow-xl"
        >
          <h2 className="text-base font-heading font-bold">Privacy choices</h2>
          <p className="mt-1.5 text-sm text-muted leading-snug">
            Essential cookies keep Àyòkáh running. For further information on
            how we use cookies you can read our{" "}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/cookies" className="underline">
              Cookies Policy
            </Link>
          </p>
          {syncStatus === "error" && (
            <p
              role="alert"
              className="mt-2.5 text-xs font-medium text-tertiary"
            >
              Sync failed.{" "}
              <button type="button" className="underline" onClick={retrySync}>
                Retry
              </button>
            </p>
          )}
          <div className="mt-3.5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => choose("rejected")}
              className="min-h-11 rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-surface touch-manipulation"
            >
              Reject optional
            </button>
            <button
              type="button"
              onClick={() => choose("accepted")}
              className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              Accept analytics
            </button>
          </div>
        </section>
      ) : (
        <button
          hidden
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="ayokah-cookie-trigger fixed bottom-4 left-4 z-40 min-h-10 rounded-full border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground shadow-md hover:bg-surface touch-manipulation"
        >
          Cookie settings
        </button>
      )}
      {syncStatus === "error" && !isOpen && (
        <div
          role="alert"
          className="ayokah-cookie-error fixed left-4 z-40 max-w-xs rounded-xl border border-tertiary bg-background px-3.5 py-2.5 text-xs font-medium text-tertiary shadow-lg"
        >
          Privacy sync failed.{" "}
          <button type="button" className="underline" onClick={retrySync}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
