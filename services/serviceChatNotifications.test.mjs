import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_SERVICE_CHAT_ENABLED = "true";

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
  key(index) { return [...this.values.keys()][index] ?? null; }
  clear() { this.values.clear(); }
}

const browser = new EventTarget();
browser.localStorage = new MemoryStorage();
Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: {
    language: "en-GB",
    languages: ["en-GB"],
    locks: { request: async (_name, callback) => callback() },
  },
});

const { apiClient } = await import("../lib/api.ts");
const { clearAuthSession, saveAuthSession } = await import("./authSession.ts");
const {
  bindChatAccount,
  bindWishlistPushAccount,
  disableNotificationDelivery,
  resumeChatAccountBindings,
  saveDeviceToken,
  suspendChatAccountBindings,
  withChatDeviceLock,
} = await import("./serviceChatNotifications.ts");

function response(config) {
  return { config, data: "", status: 204, statusText: "No Content", headers: {} };
}

function gate() {
  let release;
  const wait = new Promise((resolve) => { release = resolve; });
  let started;
  const entered = new Promise((resolve) => { started = resolve; });
  return { wait, release, entered, started };
}

test("sign-out waits for an in-flight binding and prevents rebinding", async () => {
  browser.localStorage.clear();
  resumeChatAccountBindings();
  browser.localStorage.setItem("ayokah_push_preference", "enabled");
  await saveAuthSession({ user: { id: 1, name: "Seller", email: "seller@example.test", role: "seller" } });
  const pending = gate();
  const requests = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push(`${config.method} ${config.url}`);
    if (config.method === "post" && config.url === "/auth/refresh-token/chat-device") {
      pending.started();
      await pending.wait;
    }
    return response(config);
  };
  const binding = bindChatAccount("token");
  await pending.entered;
  suspendChatAccountBindings();
  const logout = withChatDeviceLock(({ unbindAccount }) => unbindAccount("token", 1));
  const lateBinding = bindChatAccount("token");
  pending.release();
  await Promise.all([binding, logout, lateBinding]);
  assert.deepEqual(requests, [
    "post /auth/refresh-token/chat-device",
    "delete /service-chat/devices",
  ]);
  resumeChatAccountBindings();
});

test("token rotation unbinds the old guest token before binding the new one", async () => {
  await clearAuthSession();
  browser.localStorage.clear();
  browser.localStorage.setItem("ayokah_push_preference", "enabled");
  browser.localStorage.setItem("ayokah_fcm_token", "old-token");
  browser.localStorage.setItem("ayokah_chat_guest_bindings", JSON.stringify(["conversation"]));
  const requests = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push({ method: config.method, url: config.url, body: JSON.parse(config.data) });
    return response(config);
  };
  await saveDeviceToken("new-token", "web");
  assert.deepEqual(requests.map(({ method, url, body }) => [method, url, body.fcm_token]), [
    ["delete", "/service-chat/conversations/conversation/devices", "old-token"],
    ["delete", "/notifications/subscriptions", "old-token"],
    ["post", "/notifications/subscriptions", "new-token"],
    ["post", "/service-chat/conversations/conversation/devices", "new-token"],
  ]);
});

test("authenticated notification devices are linked to their user", async () => {
  await clearAuthSession();
  browser.localStorage.clear();
  browser.localStorage.setItem("ayokah_push_preference", "enabled");
  await saveAuthSession({
    user: {
      id: 42,
      name: "Buyer",
      email: "buyer@example.test",
      role: "buyer",
    },
  });
  const requests = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push({ method: config.method, url: config.url, body: JSON.parse(config.data) });
    return response(config);
  };

  await saveDeviceToken("account-token", "android", 42);

  assert.deepEqual(
    requests
      .filter(({ url }) => url === "/auth/push-subscriptions")
      .map(({ method, body }) => [method, body.fcm_token]),
    [["post", "account-token"]],
  );
});

test("notification permission can be enabled before login and linked afterward", async () => {
  await clearAuthSession();
  browser.localStorage.clear();
  browser.localStorage.setItem("ayokah_push_preference", "enabled");
  const requests = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push({
      method: config.method,
      url: config.url,
      body: JSON.parse(config.data),
    });
    return response(config);
  };

  await saveDeviceToken("anonymous-token", "web", 42);
  assert.deepEqual(
    requests.map(({ method, url }) => [method, url]),
    [["post", "/notifications/subscriptions"]],
  );
  assert.equal(browser.localStorage.getItem("ayokah_fcm_token"), "anonymous-token");

  await saveAuthSession({
    user: {
      id: 42,
      name: "Buyer",
      email: "buyer@example.test",
      role: "buyer",
    },
  });
  await bindWishlistPushAccount("anonymous-token", "web");

  assert.deepEqual(
    requests
      .filter(({ url }) => url === "/auth/push-subscriptions")
      .map(({ method, body }) => [method, body.fcm_token]),
    [["post", "anonymous-token"]],
  );
});

test("opting out during token refresh removes the new subscription without rebinding", async () => {
  await clearAuthSession();
  browser.localStorage.clear();
  browser.localStorage.setItem("ayokah_push_preference", "enabled");
  browser.localStorage.setItem("ayokah_fcm_token", "old-token");
  const pending = gate();
  const requests = [];
  apiClient.defaults.adapter = async (config) => {
    const body = JSON.parse(config.data);
    requests.push([config.method, config.url, body.fcm_token]);
    if (config.method === "post" && config.url === "/notifications/subscriptions") {
      pending.started();
      await pending.wait;
    }
    return response(config);
  };
  const refresh = saveDeviceToken("new-token", "web");
  await pending.entered;
  const optOut = disableNotificationDelivery(async () => {});
  pending.release();
  await Promise.all([refresh, optOut]);
  assert.deepEqual(requests, [
    ["delete", "/notifications/subscriptions", "old-token"],
    ["post", "/notifications/subscriptions", "new-token"],
    ["delete", "/notifications/subscriptions", "new-token"],
  ]);
  assert.equal(browser.localStorage.getItem("ayokah_fcm_token"), null);
  assert.equal(browser.localStorage.getItem("ayokah_push_preference"), "dismissed");
});

test("a lost account binding response can still be cleaned up on sign-out", async () => {
  browser.localStorage.clear();
  resumeChatAccountBindings();
  browser.localStorage.setItem("ayokah_push_preference", "enabled");
  await saveAuthSession({ user: { id: 1, name: "Seller", email: "seller@example.test", role: "seller" } });
  const requests = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push(`${config.method} ${config.url}`);
    if (config.method === "post") throw new Error("Response lost");
    return response(config);
  };
  await assert.rejects(bindChatAccount("token"), /Response lost/);
  suspendChatAccountBindings();
  await withChatDeviceLock(({ unbindAccount }) => unbindAccount("token", 1));
  assert.deepEqual(requests, [
    "post /auth/refresh-token/chat-device",
    "delete /service-chat/devices",
  ]);
  resumeChatAccountBindings();
});
