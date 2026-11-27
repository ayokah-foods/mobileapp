"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, ShoppingBag } from "lucide-react";
import { AxiosError } from "axios";
import { Capacitor } from "@capacitor/core";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { LinkedInLogo } from "@/components/auth/ProviderLogos";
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

export function CustomerRegistrationForm() {
  const router = useRouter();
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleGoogleCredential = async (credential: string) => {
    setGoogleSubmitting(true);
    try {
      const session = await loginWithGoogle(credential);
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
      toast.error("Please accept the terms and privacy policy to continue.");
      return;
    }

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
      await saveOAuthFlowState("google", { state, nonce, codeVerifier });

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
      toast.error("Please accept the terms and privacy policy to continue.");
      return;
    }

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
      await saveOAuthFlowState("linkedin", { state });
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
    <section className="space-y-7" aria-labelledby="customer-register-heading">
      <header>
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
          <ShoppingBag size={14} aria-hidden="true" />
          Customer account
        </p>
        <h1
          id="customer-register-heading"
          className="mt-4 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
        >
          Discover Àyòkáh.
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Sign up to shop and save your favourites.
        </p>
      </header>

      <div className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <div className="mb-6 flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ShieldCheck size={23} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">
              One secure step
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Choose LinkedIn or Google to create your customer account.
            </p>
          </div>
        </div>

        <div className="mb-4 space-y-2">
          <Checkbox
            checked={acceptedTerms}
            onChange={(event) => setAcceptedTerms(event.target.checked)}
            label="I agree to the Terms and Conditions and Privacy Policy."
          />
          <p className="pl-8 text-xs leading-5 text-muted">
            Read our{" "}
            <a
              href="https://ayokah.co.uk/terms-condition"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-2"
            >
              Terms and Conditions
            </a>{" "}
            and{" "}
            <a
              href="https://ayokah.co.uk/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-2"
            >
              Privacy Policy
            </a>
            .
          </p>
        </div>

        <Button
          type="button"
          fullWidth
          loading={submitting}
          onClick={handleContinueWithLinkedIn}
          className="min-h-14 rounded-2xl text-base shadow-lg shadow-primary/20"
        >
          {!submitting && <LinkedInLogo />}
          Continue with LinkedIn
          {!submitting && <ArrowRight size={17} aria-hidden="true" />}
        </Button>
        <p className="mt-3 text-center text-xs leading-5 text-muted">
          Your LinkedIn password is never shared with Àyòkáh.
        </p>
        <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>
        <GoogleSignInButton
          enabled={acceptedTerms}
          loading={googleSubmitting}
          onConsentRequired={() =>
            toast.error("Please accept the terms and privacy policy to continue.")
          }
          onCredential={handleGoogleCredential}
          onNativeStart={handleNativeGoogleSignIn}
        />
      </div>

      <div className="space-y-3 text-center text-sm text-muted">
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
        <p>
          Selling on Àyòkáh?{" "}
          <Link
            href="/register?role=seller"
            className="font-semibold text-primary hover:underline"
          >
            Create a seller account
          </Link>
        </p>
      </div>
    </section>
  );
}
