import axios from "axios";
import { Capacitor } from "@capacitor/core";
import { apiClient } from "@/lib/api";
import {
  AUTH_SESSION_CLEARED_EVENT,
  AUTH_SESSION_UPDATED_EVENT,
  getAuthSession,
} from "@/services/authSession";
import { chatHeaders, serviceChatEnabled } from "@/services/serviceChat";

export const PUSH_PREFERENCE_KEY = "ayokah_push_preference";
export const PUSH_TOKEN_KEY = "ayokah_fcm_token";
export const PUSH_CHANGE_EVENT = "ayokah:push-preference-change";
const GUEST_BINDINGS_KEY = "ayokah_chat_guest_bindings";
const ACCOUNT_BINDING_KEY = "ayokah_chat_account_binding";
const INTENT_KEY = "ayokah_push_intent";
let deviceOperation: Promise<void> = Promise.resolve();
let accountSuspended = false;
let awaitingNewSession = false;
let authListenersInstalled = false;

function serializeDeviceOperation(action: () => Promise<void>): Promise<void> {
  const run = () => {
    if (!Capacitor.isNativePlatform() && serviceChatEnabled) {
      if (!navigator.locks) {
        throw new Error("This browser cannot safely synchronize chat notifications.");
      }
      return navigator.locks.request<void>("ayokah-chat-notifications", action);
    }
    return action();
  };
  const result = deviceOperation.then(run, run);
  deviceOperation = result.then(() => undefined, () => undefined);
  return result;
}

export function suspendChatAccountBindings() {
  accountSuspended = true;
  awaitingNewSession = false;
  if (!authListenersInstalled) {
    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, () => {
      if (accountSuspended) awaitingNewSession = true;
    });
    window.addEventListener(AUTH_SESSION_UPDATED_EVENT, () => {
      if (awaitingNewSession) resumeChatAccountBindings();
    });
    authListenersInstalled = true;
  }
}

export function resumeChatAccountBindings() {
  accountSuspended = false;
  awaitingNewSession = false;
}

export function guestBindings(): string[] {
  const saved = window.localStorage.getItem(GUEST_BINDINGS_KEY);
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === "string")) {
    throw new Error("Saved chat notification settings are invalid.");
  }
  return parsed;
}

export function saveGuestBindings(ids: string[]) {
  window.localStorage.setItem(GUEST_BINDINGS_KEY, JSON.stringify(ids));
}

async function bindAccount(token: string, knownUserId?: number) {
    if (!serviceChatEnabled || accountSuspended || window.localStorage.getItem(PUSH_PREFERENCE_KEY) !== "enabled") return;
    const session = await getAuthSession();
    const id = knownUserId ?? session?.user?.id;
    if (!id) return;
    if (Capacitor.isNativePlatform() && !session?.refresh_token) {
      throw new Error("Sign in again to enable chat notifications.");
    }
    if (!window.localStorage.getItem(ACCOUNT_BINDING_KEY)) {
      window.localStorage.setItem(ACCOUNT_BINDING_KEY, String(id));
    }
    await apiClient.post("/auth/refresh-token/chat-device", {
      fcm_token: token,
      ...(Capacitor.isNativePlatform() ? { refresh_token: session?.refresh_token } : {}),
    });
    window.localStorage.setItem(ACCOUNT_BINDING_KEY, String(id));
}

async function unbindAccount(token: string, knownUserId?: number) {
    const previous = window.localStorage.getItem(ACCOUNT_BINDING_KEY);
    const session = await getAuthSession();
    const id = knownUserId ?? session?.user?.id;
    if (!id && !previous) return;
    if (!id || (previous && String(id) !== previous)) {
      throw new Error("Sign into the previous account to turn off its chat notifications.");
    }
    if (!serviceChatEnabled && !previous) return;
    await apiClient.delete("/service-chat/devices", { data: { fcm_token: token } });
    window.localStorage.removeItem(ACCOUNT_BINDING_KEY);
}

async function bindGuest(id: string) {
    if (!serviceChatEnabled || window.localStorage.getItem(PUSH_PREFERENCE_KEY) !== "enabled") return;
    const token = window.localStorage.getItem(PUSH_TOKEN_KEY);
    if (!token) throw new Error("Enable notifications again to receive chat alerts.");
    const ids = guestBindings();
    if (!ids.includes(id)) saveGuestBindings([...ids, id]);
    await apiClient.post(
      `/service-chat/conversations/${encodeURIComponent(id)}/devices`,
      { fcm_token: token },
      { headers: await chatHeaders(id) },
    );
}

async function unbindDevices(token: string, knownUserId?: number) {
  await unbindAccount(token, knownUserId);
  const ids = guestBindings();
  for (const id of ids) {
      try {
        await apiClient.delete(`/service-chat/conversations/${encodeURIComponent(id)}/devices`, {
          headers: await chatHeaders(id),
          data: { fcm_token: token },
        });
      } catch (error) {
        // Expired or rotated guest credentials can no longer receive chat pushes.
        if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error;
      }
      saveGuestBindings(guestBindings().filter((item) => item !== id));
  }
}

export function bindChatAccount(token: string, knownUserId?: number) {
  return serializeDeviceOperation(() => bindAccount(token, knownUserId));
}

export function unbindChatAccount(token: string, knownUserId?: number) {
  return serializeDeviceOperation(() => unbindAccount(token, knownUserId));
}

export function bindChatGuest(id: string) {
  return serializeDeviceOperation(() => bindGuest(id));
}

export function withChatDeviceLock(
  action: (bindings: {
    bindAccount: typeof bindAccount;
    bindGuest: typeof bindGuest;
    unbindAccount: typeof unbindAccount;
    unbindDevices: typeof unbindDevices;
  }) => Promise<void>,
) {
  return serializeDeviceOperation(() => action({ bindAccount, bindGuest, unbindAccount, unbindDevices }));
}

export function newNotificationIntent() {
  const intent = crypto.randomUUID();
  window.localStorage.setItem(INTENT_KEY, intent);
  return intent;
}

export async function bindWishlistPushAccount(
  token: string,
  deviceType: string,
  knownUserId?: number,
) {
  const session = await getAuthSession();
  if (!(knownUserId ?? session?.user?.id)) return;
  await apiClient.post("/auth/push-subscriptions", {
    fcm_token: token,
    device_type: deviceType,
    device_meta: {
      platform: deviceType,
      language: navigator.language.slice(0, 100),
    },
  });
}

export async function saveDeviceToken(token: string, deviceType: string, userId?: number, intent?: string) {
  await withChatDeviceLock(async ({ unbindDevices, bindAccount, bindGuest }) => {
    if (intent ? window.localStorage.getItem(INTENT_KEY) !== intent :
      window.localStorage.getItem(PUSH_PREFERENCE_KEY) !== "enabled") {
      throw new Error("Notification settings changed. Please try again.");
    }
    const previous = window.localStorage.getItem(PUSH_TOKEN_KEY);
    const guestIds = guestBindings();
    if (previous && previous !== token) {
      try {
        await unbindDevices(previous, userId);
      } finally {
        saveGuestBindings(guestIds);
      }
      await apiClient.delete("/notifications/subscriptions", { data: { fcm_token: previous } });
    }
    await apiClient.post("/notifications/subscriptions", {
      fcm_token: token,
      device_type: deviceType,
      device_meta: { platform: deviceType, language: navigator.language.slice(0, 100) },
    });
    await bindWishlistPushAccount(token, deviceType, userId);
    window.localStorage.setItem(PUSH_TOKEN_KEY, token);
    if (intent) {
      if (window.localStorage.getItem(INTENT_KEY) !== intent) {
        throw new Error("Notification settings changed. Please turn off notifications again.");
      }
      window.localStorage.setItem(PUSH_PREFERENCE_KEY, "enabled");
      window.dispatchEvent(new Event(PUSH_CHANGE_EVENT));
    }
    await bindAccount(token, userId);
    for (const id of guestIds) {
      try {
        await bindGuest(id);
      } catch (error) {
        if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error;
        saveGuestBindings(guestBindings().filter((item) => item !== id));
      }
    }
  });
}

export async function disableNotificationDelivery(unregister: () => Promise<void>, userId?: number) {
  newNotificationIntent();
  window.localStorage.setItem(PUSH_PREFERENCE_KEY, "dismissed");
  window.dispatchEvent(new Event(PUSH_CHANGE_EVENT));
  await withChatDeviceLock(async ({ unbindDevices }) => {
    const token = window.localStorage.getItem(PUSH_TOKEN_KEY);
    if (token) {
      await unbindDevices(token, userId);
      await apiClient.delete("/notifications/subscriptions", { data: { fcm_token: token } });
    }
    await unregister();
    window.localStorage.removeItem(PUSH_TOKEN_KEY);
  });
}
