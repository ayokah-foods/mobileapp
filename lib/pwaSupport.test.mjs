import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import {
  isIosHomeScreenApp,
  requiresIosHomeScreenInstall,
} from "./pwaSupport.ts";

const originalNavigator = globalThis.navigator;
const originalWindow = globalThis.window;

function setBrowser({ userAgent, platform, maxTouchPoints = 0, standalone }) {
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { userAgent, platform, maxTouchPoints, standalone },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      matchMedia: () => ({ matches: standalone }),
    },
  });
}

afterEach(() => {
  if (originalNavigator === undefined) delete globalThis.navigator;
  else {
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: originalNavigator,
    });
  }
  if (originalWindow === undefined) delete globalThis.window;
  else {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});

test("iPhone Safari tabs require Home Screen installation before notifications", () => {
  setBrowser({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    platform: "iPhone",
    standalone: false,
  });

  assert.equal(requiresIosHomeScreenInstall(), true);
  assert.equal(isIosHomeScreenApp(), false);
});

test("installed iOS Home Screen apps are eligible for notifications", () => {
  setBrowser({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    platform: "iPhone",
    standalone: true,
  });

  assert.equal(requiresIosHomeScreenInstall(), false);
  assert.equal(isIosHomeScreenApp(), true);
});

test("Android browsers do not require Home Screen installation", () => {
  setBrowser({
    userAgent: "Mozilla/5.0 (Linux; Android 15)",
    platform: "Linux armv8l",
    standalone: false,
  });

  assert.equal(requiresIosHomeScreenInstall(), false);
  assert.equal(isIosHomeScreenApp(), false);
});

test("Mac Safari does not require Home Screen installation", () => {
  setBrowser({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0)",
    platform: "MacIntel",
    standalone: false,
  });

  assert.equal(requiresIosHomeScreenInstall(), false);
  assert.equal(isIosHomeScreenApp(), false);
});
