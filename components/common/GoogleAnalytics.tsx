"use client";

import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const CONSENT_COOKIE = "ayokah_analytics_consent";
const CONSENT_CHANGE_EVENT = "ayokah:consent-change";
const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";

function hasAnalyticsConsent() {
  return document.cookie
    .split("; ")
    .some((cookie) => cookie === `${CONSENT_COOKIE}=accepted`);
}

function subscribe(callback: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, callback);
  return () => window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
}

export function GoogleAnalytics() {
  const pathname = usePathname();
  const consented = useSyncExternalStore(
    subscribe,
    hasAnalyticsConsent,
    () => false,
  );
  const automation =
    typeof navigator !== "undefined" &&
    (Boolean(navigator.webdriver) ||
      /headless|bot|crawler|spider|lighthouse|pagespeed|playwright|puppeteer|selenium/i.test(
        navigator.userAgent,
      ));
  useEffect(() => {
    if (!measurementId || !consented || automation) return;
    const gtag = (
      window as Window & {
        gtag?: (...args: unknown[]) => void;
      }
    ).gtag;
    gtag?.("event", "page_view", {
      page_location: window.location.href,
      page_path: pathname,
      page_title: document.title,
    });
  }, [automation, consented, pathname]);
  if (!measurementId || !consented || automation) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
        strategy="afterInteractive"
      />
      <Script id="ayokah-google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', ${JSON.stringify(measurementId)}, {
            send_page_view: false,
            anonymize_ip: true,
            allow_google_signals: false,
            allow_ad_personalization_signals: false
          });
          gtag('event', 'page_view', {
            page_location: window.location.href,
            page_path: window.location.pathname,
            page_title: document.title
          });
        `}
      </Script>
    </>
  );
}
