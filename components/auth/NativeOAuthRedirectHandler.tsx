"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { App } from "@capacitor/app";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";

const OAUTH_CALLBACK_PATHS = new Set([
  "/callback/google",
  "/callback/linkedin",
]);

export function NativeOAuthRedirectHandler() {
  const router = useRouter();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    let listener: PluginListenerHandle | null = null;

    void App.addListener("appUrlOpen", ({ url }) => {
      let callbackUrl: URL;
      try {
        callbackUrl = new URL(url);
      } catch {
        return;
      }

      if (callbackUrl.pathname === "/callback") {
        router.replace("/callback");
      } else {
        if (!OAUTH_CALLBACK_PATHS.has(callbackUrl.pathname)) return;
        if (
          !callbackUrl.searchParams.has("state") ||
          (!callbackUrl.searchParams.has("code") &&
            !callbackUrl.searchParams.has("error"))
        ) {
          return;
        }

        router.replace(`${callbackUrl.pathname}${callbackUrl.search}`);
      }
      void import("@capacitor/browser")
        .then(({ Browser }) => Browser.close())
        .catch((error: unknown) =>
          console.error("Could not close the OAuth browser.", error),
        );
    }).then((handle) => {
      if (active) {
        listener = handle;
      } else {
        void handle.remove();
      }
    }).catch((error: unknown) => {
      console.error("Could not register the OAuth callback listener.", error);
    });

    return () => {
      active = false;
      if (listener) void listener.remove();
    };
  }, [router]);

  return null;
}
