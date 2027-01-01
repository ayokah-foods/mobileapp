import type { Metadata } from "next";
import { Suspense } from "react";
import { LinkedInCallback } from "@/components/auth/LinkedInCallback";
import { NativeOAuthCallbackRedirect } from "@/components/auth/NativeOAuthCallbackRedirect";

export const metadata: Metadata = {
  title: "Complete LinkedIn sign-in",
  robots: { index: false, follow: false },
};

export default function LinkedInCallbackPage() {
  return (
    <Suspense
      fallback={
        <p className="text-center text-sm text-muted">Completing sign-in…</p>
      }
    >
      <NativeOAuthCallbackRedirect provider="linkedin">
        <LinkedInCallback />
      </NativeOAuthCallbackRedirect>
    </Suspense>
  );
}
