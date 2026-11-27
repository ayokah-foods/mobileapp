"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BellRing, X } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { apiClient } from "@/lib/api";

type Preference = "enabled" | "dismissed" | null;
type PromptStatus = "idle" | "working" | "error";

const PREFERENCE_KEY = "ayokah_push_preference";
const TOKEN_KEY = "ayokah_fcm_token";
const CHANGE_EVENT = "ayokah:push-preference-change";

function subscribeToPreference(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
}

function readPreference(): Preference {
  const value = window.localStorage.getItem(PREFERENCE_KEY);
  return value === "enabled" || value === "dismissed" ? value : null;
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

function savePreference(preference: Exclude<Preference, null>) {
  window.localStorage.setItem(PREFERENCE_KEY, preference);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

type FirebaseWebEnvironment = {
  NEXT_PUBLIC_FIREBASE_API_KEY: string | undefined;
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: string | undefined;
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: string | undefined;
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: string | undefined;
  NEXT_PUBLIC_FIREBASE_APP_ID: string | undefined;
  NEXT_PUBLIC_FIREBASE_VAPID_KEY: string | undefined;
};

function isFirebaseWebEnvironmentConfigured(
  variables: FirebaseWebEnvironment,
): variables is { [Key in keyof FirebaseWebEnvironment]: string } {
  return Object.values(variables).every(Boolean);
}

function getWebFirebaseConfig() {
  const variables: FirebaseWebEnvironment = {
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_VAPID_KEY:
      process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
      process.env.NEXT_PUBLIC_VAPID_KEY,
  };
  const missing = Object.entries(variables)
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (!isFirebaseWebEnvironmentConfigured(variables)) {
    throw new Error(`Web push setup is missing: ${missing.join(", ")}.`);
  }

  const config = {
    apiKey: variables.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: variables.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: variables.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    messagingSenderId: variables.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: variables.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  return {
    config,
    vapidKey: variables.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  };
}

async function getWebMessaging() {
  const { config } = getWebFirebaseConfig();
  const { getApps, initializeApp } = await import("firebase/app");
  const firebaseApp = getApps()[0] ?? initializeApp(config);
  const { getMessaging } = await import("firebase/messaging");
  return getMessaging(firebaseApp);
}

async function saveDeviceToken(token: string, deviceType: string) {
  await apiClient.post("/notifications/subscriptions", {
    fcm_token: token,
    device_type: deviceType,
    device_meta: {
      platform: deviceType,
      language: navigator.language.slice(0, 100),
    },
  });
  window.localStorage.setItem(TOKEN_KEY, token);
}

async function registerNativeDevice(requestPermission: boolean) {
  const { PushNotifications } = await import("@capacitor/push-notifications");
  let permission = await PushNotifications.checkPermissions();

  if (permission.receive !== "granted" && requestPermission) {
    permission = await PushNotifications.requestPermissions();
  }

  if (permission.receive !== "granted") {
    throw new Error(
      "Notifications are blocked. You can enable them in your device settings.",
    );
  }

  await new Promise<void>((resolve, reject) => {
    let completed = false;
    let registrationListener:
      | Awaited<ReturnType<typeof PushNotifications.addListener>>
      | undefined;
    let errorListener:
      | Awaited<ReturnType<typeof PushNotifications.addListener>>
      | undefined;
    let registrationTimeout: ReturnType<typeof setTimeout> | undefined;

    const finish = async (error?: Error) => {
      if (completed) return;
      completed = true;
      if (registrationTimeout) clearTimeout(registrationTimeout);
      await registrationListener?.remove();
      await errorListener?.remove();
      if (error) reject(error);
      else resolve();
    };

    void (async () => {
      registrationListener = await PushNotifications.addListener(
        "registration",
        async ({ value }) => {
          try {
            await saveDeviceToken(value, Capacitor.getPlatform());
            await finish();
          } catch (error) {
            await finish(
              error instanceof Error
                ? error
                : new Error("Could not save this device."),
            );
          }
        },
      );
      errorListener = await PushNotifications.addListener(
        "registrationError",
        ({ error }) => {
          void finish(new Error(error));
        },
      );
      registrationTimeout = setTimeout(() => {
        void finish(
          new Error("Device registration timed out. Please try again."),
        );
      }, 30_000);
      await PushNotifications.register();
    })().catch((error: unknown) => {
      void finish(
        error instanceof Error
          ? error
          : new Error("Could not register this device."),
      );
    });
  });
}

async function registerWebDevice(requestPermission: boolean) {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    throw new Error("Push notifications are not supported by this browser.");
  }

  const { isSupported, getToken } = await import("firebase/messaging");
  if (!(await isSupported())) {
    throw new Error("Push notifications are not supported by this browser.");
  }

  const { config, vapidKey } = getWebFirebaseConfig();
  let permission = Notification.permission;
  if (permission !== "granted" && requestPermission) {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    throw new Error(
      permission === "denied"
        ? "Notifications are blocked in browser settings."
        : "Notification permission was not granted.",
    );
  }

  const serviceWorkerUrl = new URL(
    "/firebase-messaging-sw.js",
    window.location.origin,
  );
  for (const [key, value] of Object.entries(config)) {
    serviceWorkerUrl.searchParams.set(key, value);
  }
  const registration = await navigator.serviceWorker.register(
    `${serviceWorkerUrl.pathname}${serviceWorkerUrl.search}`,
  );
  const token = await getToken(await getWebMessaging(), {
    vapidKey,
    serviceWorkerRegistration: registration,
  });
  if (!token) throw new Error("Firebase did not return a browser token.");

  await saveDeviceToken(token, "web");
}

async function subscribeToNotifications(requestPermission: boolean) {
  if (Capacitor.isNativePlatform()) {
    await registerNativeDevice(requestPermission);
    return;
  }
  await registerWebDevice(requestPermission);
}

async function unsubscribeFromNotifications() {
  const token = window.localStorage.getItem(TOKEN_KEY);
  if (token) {
    await apiClient.delete("/notifications/subscriptions", {
      data: { fcm_token: token },
    });
  }

  if (Capacitor.isNativePlatform()) {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    await PushNotifications.unregister();
  } else if (
    "Notification" in window &&
    Notification.permission === "granted"
  ) {
    const { deleteToken, isSupported } = await import("firebase/messaging");
    if (await isSupported()) {
      await deleteToken(await getWebMessaging());
    }
  }

  window.localStorage.removeItem(TOKEN_KEY);
  savePreference("dismissed");
}

function getNotificationErrorMessage(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : fallback;

  if (
    message.includes("installations/request-failed") ||
    message.includes("403 PERMISSION_DENIED")
  ) {
    return "Firebase Installations API is enabled, but rejected this browser request. In Google Cloud Console → APIs & Services → Credentials, check that the web API key used by NEXT_PUBLIC_FIREBASE_API_KEY allows this site's HTTP referrer and the Firebase Installations API. Confirm the Firebase web app config belongs to this project.";
  }

  return message;
}

export function NotificationPrompt() {
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const preference = useSyncExternalStore(
    subscribeToPreference,
    readPreference,
    () => null,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [status, setStatus] = useState<PromptStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const automaticRegistrationStarted = useRef(false);
  const isOpen = preference === null || settingsOpen;

  useEffect(() => {
    if (preference !== "enabled" || automaticRegistrationStarted.current) {
      return;
    }

    automaticRegistrationStarted.current = true;
    void subscribeToNotifications(false).catch((error: unknown) => {
      console.error("Could not refresh the push notification token.", error);
    });
  }, [preference]);

  const enableNotifications = async () => {
    setStatus("working");
    setErrorMessage("");
    try {
      await subscribeToNotifications(true);
      savePreference("enabled");
      setSettingsOpen(false);
      setStatus("idle");
    } catch (error) {
      setErrorMessage(
        getNotificationErrorMessage(
          error,
          "We could not enable notifications. Please try again.",
        ),
      );
      setStatus("error");
    }
  };

  const disableNotifications = async () => {
    setStatus("working");
    setErrorMessage("");
    try {
      await unsubscribeFromNotifications();
      setSettingsOpen(false);
      setStatus("idle");
    } catch (error) {
      setErrorMessage(
        getNotificationErrorMessage(
          error,
          "We could not update this device. Please try again.",
        ),
      );
      setStatus("error");
    }
  };

  const dismiss = () => {
    savePreference("dismissed");
    setSettingsOpen(false);
    setStatus("idle");
    setErrorMessage("");
  };

  if (!hydrated) return null;

  return (
    <>
      {isOpen ? (
        <section
          aria-label="Notification preferences"
          className="fixed inset-x-4 bottom-20 z-[55] mx-auto max-w-lg rounded-2xl border border-border bg-background p-5 text-foreground shadow-2xl md:bottom-4 md:left-auto md:right-4 md:mx-0"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <BellRing size={21} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-heading text-lg font-semibold">
                  Stay in the loop
                </h2>
                {preference !== null && (
                  <button
                    type="button"
                    aria-label="Close notification settings"
                    onClick={() => setSettingsOpen(false)}
                    className="rounded-full p-1 text-muted hover:text-foreground"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                )}
              </div>
              <p className="mt-1 text-sm leading-snug text-muted">
                Get order updates, new arrivals, and Àyòkáh events. Turn off
                anytime.
              </p>
            </div>
          </div>

          {status === "error" && (
            <p role="alert" className="mt-3 text-sm text-tertiary">
              {errorMessage}
            </p>
          )}

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={dismiss}
              disabled={status === "working"}
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-medium hover:bg-surface disabled:opacity-60"
            >
              Not now
            </button>
            {preference === "enabled" ? (
              <button
                type="button"
                onClick={disableNotifications}
                disabled={status === "working"}
                className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
              >
                {status === "working"
                  ? "Updating..."
                  : "Turn off notifications"}
              </button>
            ) : (
              <button
                type="button"
                onClick={enableNotifications}
                disabled={status === "working"}
                className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
              >
                {status === "working" ? "Enabling..." : "Enable notifications"}
              </button>
            )}
          </div>
        </section>
      ) : (
        <button
          hidden={preference === "enabled"}
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Notification settings"
          title="Notification settings"
          className="fixed bottom-20 left-4 z-40 flex size-10 items-center justify-center rounded-full border border-border bg-background text-primary shadow-lg hover:bg-surface md:bottom-4"
        >
          <BellRing size={18} aria-hidden="true" />
        </button>
      )}
    </>
  );
}
