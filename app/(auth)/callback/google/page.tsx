import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleCallback } from "@/components/auth/GoogleCallback";
import { NativeOAuthCallbackRedirect } from "@/components/auth/NativeOAuthCallbackRedirect";

export const metadata: Metadata = {
  title: "Complete Google sign-in",
  robots: { index: false, follow: false },
};

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <p className="text-center text-sm text-muted">Completing sign-in…</p>
      }
    >
      <NativeOAuthCallbackRedirect provider="google">
        <GoogleCallback />
      </NativeOAuthCallbackRedirect>
    </Suspense>
  );
}
