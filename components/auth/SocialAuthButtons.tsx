"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { Capacitor } from "@capacitor/core";
import toast from "react-hot-toast";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import {
  AppleLogo,
  LinkedInLogo,
} from "@/components/auth/ProviderLogos";
import { SocialButtonFace } from "@/components/auth/SocialButtonFace";
import {
  getGoogleOAuthConfig,
  getLinkedInOAuthConfig,
  loginWithGoogle,
  type LinkedInOAuthConfig,
} from "@/services/auth";
import { getRoleHomePath } from "@/services/authRoutes";
import { saveAuthSession } from "@/services/authSession";
import { saveOAuthFlowState } from "@/services/oauthFlowState";

const LINKEDIN_AUTHORIZATION_ENDPOINT =
  "https://www.linkedin.com/oauth/v2/authorization";
const GOOGLE_AUTHORIZATION_ENDPOINT =
  "https://accounts.google.com/o/oauth2/v2/auth";
const CONSENT_MESSAGE =
  "Please accept the terms and privacy policy to continue.";

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return window
    .btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function createRandomToken(): string {
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  return encodeBase64Url(bytes);
}

async function createCodeChallenge(codeVerifier: string): Promise<string> {
  const digest = await window.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(codeVerifier),
  );
  return encodeBase64Url(new Uint8Array(digest));
}

function buildLinkedInAuthorizationUrl(
  config: LinkedInOAuthConfig,
  state: string,
): string {
  const url = new URL(LINKEDIN_AUTHORIZATION_ENDPOINT);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: config.client_id,
    redirect_uri: config.redirect_uri,
    scope: "openid profile email",
    state,
  }).toString();
  return url.toString();
}

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "We could not complete Google sign-in. Please try again.";
}

interface SocialAuthButtonsProps {
  /** Registration passes the checkbox state; sign-in omits it. */
  acceptedTerms?: boolean;
  registrationPhone?: {
    phone: string;
    countryCode: string;
    dialCode: string;
    phoneDigits: number;
  };
}

interface RegistrationPayload {
  phone: string;
  country_iso: string;
  accepted_terms: true;
}

export function SocialAuthButtons({
  acceptedTerms = true,
  registrationPhone,
}: SocialAuthButtonsProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleContinueWithApple = () => {
    if (!acceptedTerms) {
      toast.error(CONSENT_MESSAGE);
      return;
    }
    toast.error(
      "Apple sign-in is coming soon. Please use Google or LinkedIn for now.",
    );
  };

  const getRegistrationPayload = (showError = false) => {
    if (!registrationPhone) return undefined;
    const nationalNumber = registrationPhone.phone.startsWith(
      registrationPhone.dialCode,
    )
      ? registrationPhone.phone
          .slice(registrationPhone.dialCode.length)
          .replace(/\D/g, "")
      : "";

    if (
      nationalNumber.length !== registrationPhone.phoneDigits ||
      !/^\d+$/.test(nationalNumber)
    ) {
      if (showError) {
        toast.error("Enter a valid phone number for the selected country.");
      }
      return null;
    }

    return {
      phone: `${registrationPhone.dialCode}${nationalNumber}`,
      country_iso: registrationPhone.countryCode,
      accepted_terms: true,
    } satisfies RegistrationPayload;
  };

  const handleConsentRequired = () => {
    if (!acceptedTerms) {
      toast.error(CONSENT_MESSAGE);
      return;
    }
    getRegistrationPayload(true);
  };

  const handleGoogleCredential = async (credential: string) => {
    const registration = getRegistrationPayload(true);
    if (registration === null) return;
    setGoogleSubmitting(true);
    try {
      const session = await loginWithGoogle(credential, registration);
      await saveAuthSession(session);
      toast.success("You’re signed in.");
      router.replace(getRoleHomePath(session.user.role) ?? "/");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleNativeGoogleSignIn = async () => {
    if (!acceptedTerms) {
      toast.error(CONSENT_MESSAGE);
      return;
    }
    const registration = getRegistrationPayload(true);
    if (registration === null) return;

    setGoogleSubmitting(true);
    try {
      const config = await getGoogleOAuthConfig();
      if (!config.redirect_uri) {
        throw new Error(
          "Google app sign-in needs a registered redirect URI. Use LinkedIn for now.",
        );
      }
      if (new URL(config.redirect_uri).protocol !== "https:") {
        throw new Error(
          "Google app sign-in requires an HTTPS universal-link callback.",
        );
      }

      const state = createRandomToken();
      const nonce = createRandomToken();
      const codeVerifier = createRandomToken();
      const codeChallenge = await createCodeChallenge(codeVerifier);
      await saveOAuthFlowState("google", {
        state,
        nonce,
        codeVerifier,
        ...(registration
          ? {
              phone: registration.phone,
              countryIso: registration.country_iso,
              acceptedTerms: registration.accepted_terms,
            }
          : {}),
      });

      const authorizationUrl = new URL(GOOGLE_AUTHORIZATION_ENDPOINT);
      authorizationUrl.search = new URLSearchParams({
        client_id: config.client_id,
        redirect_uri: config.redirect_uri,
        response_type: "code",
        scope: "openid email profile",
        state,
        nonce,
        code_challenge: codeChallenge,
        code_challenge_method: "S256",
        prompt: "select_account",
      }).toString();

      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url: authorizationUrl.toString() });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleContinueWithLinkedIn = async () => {
    if (!acceptedTerms) {
      toast.error(CONSENT_MESSAGE);
      return;
    }
    const registration = getRegistrationPayload(true);
    if (registration === null) return;

    setSubmitting(true);
    try {
      const config = await getLinkedInOAuthConfig();
      if (
        Capacitor.isNativePlatform() &&
        new URL(config.redirect_uri).protocol !== "https:"
      ) {
        throw new Error(
          "LinkedIn app sign-in requires an HTTPS universal-link callback.",
        );
      }
      const state = createRandomToken();
      await saveOAuthFlowState("linkedin", {
        state,
        ...(registration
          ? {
              phone: registration.phone,
              countryIso: registration.country_iso,
              acceptedTerms: registration.accepted_terms,
            }
          : {}),
      });
      const url = buildLinkedInAuthorizationUrl(config, state);
      if (Capacitor.isNativePlatform()) {
        const { Browser } = await import("@capacitor/browser");
        await Browser.open({ url });
      } else {
        window.location.assign(url);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "LinkedIn sign-in could not be started. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-stretch gap-3">
      <GoogleSignInButton
        enabled={acceptedTerms && getRegistrationPayload() !== null}
        loading={googleSubmitting}
        onConsentRequired={handleConsentRequired}
        onCredential={handleGoogleCredential}
        onNativeStart={handleNativeGoogleSignIn}
      />
      <button
        type="button"
        disabled={submitting}
        onClick={handleContinueWithLinkedIn}
        aria-label="Continue with LinkedIn"
        className="block min-w-0 flex-1 rounded-2xl disabled:cursor-wait"
      >
        <SocialButtonFace
          logo={<LinkedInLogo size={20} />}
          label={submitting ? "Opening LinkedIn…" : "Continue with LinkedIn"}
          loading={submitting}
        />
      </button>
      <button
        type="button"
        disabled={submitting || googleSubmitting}
        onClick={handleContinueWithApple}
        aria-label="Continue with Apple"
        className="block min-w-0 flex-1 rounded-2xl disabled:cursor-wait"
      >
        <span
          aria-hidden="true"
          className="flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border border-black bg-black px-2 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-60 sm:justify-start sm:px-3"
        >
          <span className="flex size-6 shrink-0 items-center justify-center">
            <AppleLogo size={21} />
          </span>
          <span className="hidden min-w-0 flex-1 truncate text-left sm:block">
            Continue with Apple
          </span>
        </span>
      </button>
    </div>
  );
}
