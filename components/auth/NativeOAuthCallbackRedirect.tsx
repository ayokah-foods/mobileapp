"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";

const APP_PACKAGE = "co.uk.ayokah.mobile";
const SITE_URL = "https://ayokah.co.uk";

interface NativeOAuthCallbackRedirectProps {
  provider: "google" | "linkedin";
  children: React.ReactNode;
}

export function NativeOAuthCallbackRedirect({
  provider,
  children,
}: NativeOAuthCallbackRedirectProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    const isAndroid = /Android/i.test(navigator.userAgent);
    const isWebFallback =
      currentUrl.searchParams.get("native_fallback") === "1";

    if (
      Capacitor.isNativePlatform() ||
      !isAndroid ||
      isWebFallback
    ) {
      setReady(true);
      return;
    }

    const callbackPath = `/callback/${provider}`;
    const fallbackUrl = new URL(`${SITE_URL}${callbackPath}`);
    currentUrl.searchParams.forEach((value, key) => {
      fallbackUrl.searchParams.append(key, value);
    });
    fallbackUrl.searchParams.set("native_fallback", "1");

    const intentUrl =
      `intent://callback/${provider}${currentUrl.search}` +
      `#Intent;scheme=ayokah;package=${APP_PACKAGE}` +
      `;S.browser_fallback_url=${encodeURIComponent(fallbackUrl.toString())};end`;
    window.location.assign(intentUrl);
  }, [provider]);

  if (!ready) {
    return (
      <p className="text-center text-sm text-muted">Opening Àyòkáh…</p>
    );
  }
  return children;
}
