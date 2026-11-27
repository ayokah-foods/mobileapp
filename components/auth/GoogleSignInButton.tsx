"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Script from "next/script";
import { AxiosError } from "axios";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/common/Button";
import { getGoogleOAuthConfig } from "@/services/auth";
import { GoogleLogo } from "@/components/auth/ProviderLogos";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityServices {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
        auto_select: false;
      }) => void;
      renderButton: (
        container: HTMLElement,
        options: {
          type: "standard";
          theme: "outline";
          size: "large";
          text: "continue_with";
          shape: "rectangular";
          logo_alignment: "left";
          width: number;
          use_fedcm_for_button: true;
        },
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityServices;
  }
}

interface GoogleSignInButtonProps {
  enabled: boolean;
  loading: boolean;
  onConsentRequired: () => void;
  onCredential: (credential: string) => void;
  onNativeStart: () => void;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "Google sign-in could not be loaded.";
}

export function GoogleSignInButton({
  enabled,
  loading,
  onConsentRequired,
  onCredential,
  onNativeStart,
}: GoogleSignInButtonProps) {
  const buttonContainer = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const isNative = useSyncExternalStore(
    () => () => undefined,
    () => Capacitor.isNativePlatform(),
    () => false,
  );
  const [clientId, setClientId] = useState<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!enabled || isNative) return;

    let active = true;
    getGoogleOAuthConfig()
      .then(({ client_id }) => {
        if (active) setClientId(client_id);
      })
      .catch((reason: unknown) => {
        if (active) setError(getErrorMessage(reason));
      });

    return () => {
      active = false;
    };
  }, [enabled, isNative]);

  useEffect(() => {
    const container = buttonContainer.current;
    if (!enabled || isNative || !clientId || !scriptReady || !container) {
      container?.replaceChildren();
      return;
    }

    const google = window.google;
    if (!google) return;

    google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        if (!response.credential) {
          setError("Google did not return a sign-in credential. Please retry.");
          return;
        }
        onCredentialRef.current(response.credential);
      },
      auto_select: false,
    });
    google.accounts.id.renderButton(container, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "rectangular",
      logo_alignment: "left",
      width: Math.min(container.clientWidth || 320, 400),
      use_fedcm_for_button: true,
    });
  }, [clientId, enabled, isNative, loading, scriptReady]);

  if (loading) {
    return (
      <Button
        type="button"
        variant="outline"
        fullWidth
        loading
        className="min-h-14 rounded-2xl text-base"
      >
        Signing in with Google…
      </Button>
    );
  }

  if (!enabled) {
    return (
      <Button
        type="button"
        variant="outline"
        fullWidth
        onClick={onConsentRequired}
        className="min-h-14 rounded-2xl text-base"
      >
        <GoogleLogo />
        Continue with Google
      </Button>
    );
  }

  if (isNative) {
    return (
      <Button
        type="button"
        variant="outline"
        fullWidth
        loading={loading}
        onClick={onNativeStart}
        className="min-h-14 rounded-2xl text-base"
      >
        {!loading && <GoogleLogo />}
        {loading ? "Opening Google…" : "Continue with Google"}
      </Button>
    );
  }

  const isReady = Boolean(clientId && scriptReady && !error);

  return (
    <div className="space-y-2">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setError("Google sign-in could not be loaded.")}
      />
      {isReady ? (
        <div
          ref={buttonContainer}
          className="flex min-h-14 w-full items-center justify-center overflow-hidden"
          aria-label="Continue with Google"
        />
      ) : (
        <Button
          type="button"
          variant="outline"
          fullWidth
          disabled
          className="min-h-14 rounded-2xl text-base"
        >
          <GoogleLogo />
          {error ? "Google sign-in unavailable" : "Loading Google sign-in…"}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-center text-xs leading-5 text-tertiary">
          {error}
        </p>
      )}
    </div>
  );
}
