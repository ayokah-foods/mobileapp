"use client";

import { useEffect } from "react";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import { getWebMessaging } from "@/components/common/NotificationPrompt";
import { serviceChatEnabled } from "@/services/serviceChat";
import { PUSH_CHANGE_EVENT, PUSH_PREFERENCE_KEY, saveDeviceToken } from "@/services/serviceChatNotifications";

function isChatNotification(data: unknown): boolean {
  return typeof data === "object" && data !== null && "type" in data && data.type === "service_chat";
}

export function NativeChatNotifications() {
  const router = useRouter();
  const { currentUser } = useMarketplaceCommerce();

  useEffect(() => {
    if (!serviceChatEnabled) return;
    let active = true;
    const listeners: PluginListenerHandle[] = [];
    let stopWeb: (() => void) | undefined;
    let webGeneration = 0;
    async function setupWeb() {
      const generation = ++webGeneration;
      stopWeb?.();
      stopWeb = undefined;
      if (window.localStorage.getItem(PUSH_PREFERENCE_KEY) !== "enabled" ||
          !("Notification" in window) || Notification.permission !== "granted") return;
      const { isSupported, onMessage } = await import("firebase/messaging");
      if (!(await isSupported())) throw new Error("Browser notifications are unsupported.");
      const messaging = await getWebMessaging();
      if (!active || generation !== webGeneration) return;
      stopWeb = onMessage(messaging, (payload) => {
        if (!isChatNotification(payload.data) ||
            window.localStorage.getItem(PUSH_PREFERENCE_KEY) !== "enabled") return;
        void navigator.serviceWorker.getRegistration("/").then(async (registration) => {
          if (!registration) throw new Error("Notification service worker is unavailable.");
          await registration.showNotification("New service message", {
            body: "You have a new message. Open Àyòkáh to view it.",
            icon: "/android-chrome-192x192.png",
            data: { type: "service_chat" },
          });
        }).catch((error: unknown) => {
          console.error("Could not display a chat notification.", error);
          toast.error("Could not display a chat notification.");
        });
      });
    }
    async function setup() {
      if (!Capacitor.isNativePlatform()) {
        await setupWeb();
        return;
      }
      const { FirebaseMessaging } = await import("@capacitor-firebase/messaging");
      const action = await FirebaseMessaging.addListener("notificationActionPerformed", ({ notification }) => {
        if (isChatNotification(notification.data)) router.push("/chat");
      });
      if (!active) {
        await action.remove();
        return;
      }
      listeners.push(action);
      const tokenListener = await FirebaseMessaging.addListener("tokenReceived", ({ token }) => {
        if (window.localStorage.getItem(PUSH_PREFERENCE_KEY) !== "enabled") return;
        void saveDeviceToken(token, Capacitor.getPlatform(), currentUser?.id).catch((error: unknown) => {
          console.error("Could not update chat notification token.", error);
          toast.error("Could not update notifications. Open notification settings to retry.");
        });
      });
      if (!active) {
        await tokenListener.remove();
        return;
      }
      listeners.push(tokenListener);
      if (Capacitor.getPlatform() === "android") {
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        const localAction = await LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
          if (isChatNotification(notification.extra)) router.push("/chat");
        });
        if (!active) {
          await localAction.remove();
          return;
        }
        listeners.push(localAction);
        const received = await FirebaseMessaging.addListener("notificationReceived", ({ notification }) => {
          if (!isChatNotification(notification.data) ||
              document.visibilityState !== "visible" ||
              window.localStorage.getItem(PUSH_PREFERENCE_KEY) !== "enabled") return;
          void (async () => {
            const permission = await LocalNotifications.checkPermissions();
            if (permission.display !== "granted") {
              throw new Error("Notification permission is not granted.");
            }
            const id = crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
            await LocalNotifications.schedule({ notifications: [{
              id,
              title: "New service message",
              body: "You have a new message. Open Àyòkáh to view it.",
              extra: { type: "service_chat" },
              isExactNotification: false,
            }] });
          })().catch((error: unknown) => {
            console.error("Could not display a chat notification.", error);
            toast.error("Could not display a chat notification.");
          });
        });
        if (!active) {
          await received.remove();
          return;
        }
        listeners.push(received);
      }
    }
    void setup().catch((error: unknown) => {
      console.error("Could not listen for chat notifications.", error);
      toast.error("Chat notification handling is unavailable.");
    });
    const preferenceChanged = () => {
      if (Capacitor.isNativePlatform()) return;
      void setupWeb().catch((error: unknown) => {
        console.error("Could not listen for chat notifications.", error);
        toast.error("Chat notification handling is unavailable.");
      });
    };
    window.addEventListener(PUSH_CHANGE_EVENT, preferenceChanged);
    const onStorage = (event: StorageEvent) => {
      if (event.key === PUSH_PREFERENCE_KEY) preferenceChanged();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      webGeneration++;
      stopWeb?.();
      window.removeEventListener(PUSH_CHANGE_EVENT, preferenceChanged);
      window.removeEventListener("storage", onStorage);
      for (const listener of listeners) void listener.remove();
    };
  }, [router, currentUser?.id]);

  return null;
}
