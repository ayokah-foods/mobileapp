import assert from "node:assert/strict";
import { test } from "node:test";

import { shouldBypassSessionAuth } from "./api";

test("seller promotion uses the saved session and can refresh an expired token", () => {
  assert.equal(shouldBypassSessionAuth("/auth/become-seller"), false);
});

test("public auth routes do not use the saved session", () => {
  assert.equal(shouldBypassSessionAuth("/auth/login"), true);
  assert.equal(shouldBypassSessionAuth("/auth/google"), true);
});

test("session lookup and chat-device refresh keep their special auth handling", () => {
  assert.equal(shouldBypassSessionAuth("/auth/session"), false);
  assert.equal(shouldBypassSessionAuth("/auth/refresh-token/chat-device"), false);
  assert.equal(shouldBypassSessionAuth("/auth/push-subscriptions"), false);
});
