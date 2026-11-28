"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BadgeCheck } from "lucide-react";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const checkoutSession = searchParams.get("checkout_session");
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:py-24">
      <BadgeCheck
        size={52}
        className="mx-auto text-primary"
        aria-hidden="true"
      />
      <h1 className="mt-5 font-heading text-3xl font-bold text-foreground">
        Payment submitted
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        We’re confirming your payment and preparing your order. You’ll receive
        an email update shortly.
      </p>
      {checkoutSession && (
        <p className="mt-3 text-xs text-muted">
          Checkout reference: {checkoutSession}
        </p>
      )}
      <Link
        href="/items"
        className="mt-7 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
      >
        Continue browsing
      </Link>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-muted">
          Confirming payment…
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
