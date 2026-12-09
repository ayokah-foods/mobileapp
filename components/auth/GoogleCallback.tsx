"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, LoaderCircle } from "lucide-react";
import { AxiosError } from "axios";
import { loginWithGoogleCode } from "@/services/auth";
import { getRoleHomePath } from "@/services/authRoutes";
import { saveAuthSession } from "@/services/authSession";
import { consumeOAuthFlowState } from "@/services/oauthFlowState";

function errorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "We could not finish Google sign-in. Please try again.";
}

export function GoogleCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const processed = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    void Promise.resolve()
      .then(async () => {
        const state = searchParams.get("state");
        const code = searchParams.get("code");
        const providerError = searchParams.get("error");
        const flowState = await consumeOAuthFlowState("google");

        if (!flowState || !state || state !== flowState.state) {
          throw new Error(
            "This Google sign-in link has expired. Please try again.",
          );
        }

        if (providerError) {
          throw new Error("Google sign-in was cancelled. You can try again.");
        }

        if (!code || !flowState.codeVerifier || !flowState.nonce) {
          throw new Error(
            "Google did not return a complete sign-in response. Please retry.",
          );
        }

        const session = await loginWithGoogleCode(
          code,
          flowState.codeVerifier,
          flowState.nonce,
          flowState.phone && flowState.countryIso
            ? {
                phone: flowState.phone,
                country_iso: flowState.countryIso,
                accepted_terms: flowState.acceptedTerms === true,
              }
            : undefined,
        );
        await saveAuthSession(session);
        router.replace(getRoleHomePath(session.user.role) ?? "/");
      })
      .catch((reason: unknown) => setError(errorMessage(reason)));
  }, [router, searchParams]);

  if (error) {
    return (
      <section
        className="mx-auto max-w-lg space-y-5 rounded-3xl border border-border bg-surface p-6 text-center sm:p-8"
        aria-labelledby="google-error-heading"
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-tertiary/10 text-tertiary">
          <AlertCircle size={26} aria-hidden="true" />
        </span>
        <div>
          <h1
            id="google-error-heading"
            className="font-heading text-2xl font-bold text-foreground"
          >
            Sign-in didn&apos;t finish
          </h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-muted">
            {error}
          </p>
        </div>
        <Link
          href="/register?role=customer"
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Try another sign-in method
        </Link>
      </section>
    );
  }

  return (
    <section
      className="mx-auto max-w-lg space-y-4 rounded-3xl border border-border bg-surface p-6 text-center sm:p-8"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <LoaderCircle size={26} className="animate-spin" aria-hidden="true" />
      </span>
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Signing you in
        </h1>
        <p className="mt-2 text-sm text-muted">
          Confirming your Google account…
        </p>
      </div>
    </section>
  );
}
