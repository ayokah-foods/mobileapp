"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Download, X } from "lucide-react";
import { Button } from "@/components/common/Button";
import { markPwaInstallPromptHandled } from "@/hooks/useEngagementPromptState";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISSED_KEY = "ayokah:pwa-install-dismissed";
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

function wasRecentlyDismissed() {
  const value = window.localStorage.getItem(DISMISSED_KEY);
  const dismissedAt = value ? Number(value) : 0;
  return Number.isFinite(dismissedAt) && Date.now() - dismissedAt < DISMISS_DURATION_MS;
}

export function PwaInstallPrompt({
  promptReady = true,
}: {
  promptReady?: boolean;
}) {
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosInstructions, setShowIosInstructions] = useState(false);

  useEffect(() => {
    if (
      Capacitor.isNativePlatform() ||
      isStandalone()
    ) {
      markPwaInstallPromptHandled();
      return;
    }

    if (wasRecentlyDismissed()) {
      markPwaInstallPromptHandled();
      return;
    }

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/ayokah-app-sw.js");
    }

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallEvent(null);
      setShowIosInstructions(false);
      markPwaInstallPromptHandled();
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    const isIos =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const iosTimer = isIos
      ? window.setTimeout(() => setShowIosInstructions(true), 0)
      : null;

    return () => {
      if (iosTimer !== null) window.clearTimeout(iosTimer);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (!promptReady || installEvent || showIosInstructions) return;
    const timeout = window.setTimeout(markPwaInstallPromptHandled, 2000);
    return () => window.clearTimeout(timeout);
  }, [installEvent, promptReady, showIosInstructions]);

  const dismiss = () => {
    window.localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    markPwaInstallPromptHandled();
    setInstallEvent(null);
    setShowIosInstructions(false);
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    setInstallEvent(null);
    if (choice.outcome === "dismissed") {
      dismiss();
    } else {
      markPwaInstallPromptHandled();
    }
  };

  if (!promptReady || (!installEvent && !showIosInstructions)) return null;

  return (
    <aside className="pwa-install-prompt" aria-label="Install Àyòkáh app">
      <span className="pwa-install-prompt-icon">
        <Download className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-heading text-sm font-bold">Install Àyòkáh</p>
        <p className="mt-0.5 text-xs leading-5 text-muted">
          {installEvent
            ? "Add Àyòkáh to your home screen for faster access."
            : "In Safari, tap Share, then Add to Home Screen."}
        </p>
      </div>
      {installEvent && (
        <Button
          type="button"
          className="min-h-10 shrink-0 px-4 text-sm"
          onClick={install}
        >
          Install
        </Button>
      )}
      <button
        type="button"
        aria-label="Dismiss install prompt"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface"
        onClick={dismiss}
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </aside>
  );
}
