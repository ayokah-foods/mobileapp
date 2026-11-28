"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, LoaderCircle } from "lucide-react";
import { confirmCheckoutPayment } from "@/services/commerce";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const checkoutSession = searchParams.get("checkout_session");
  const paymentIntent = searchParams.get("payment_intent");
  const [confirmation, setConfirmation] = useState<
    "confirming" | "succeeded" | "processing" | "failed"
  >(
    checkoutSession && paymentIntent ? "confirming" : "failed",
  );

  useEffect(() => {
    if (!checkoutSession || !paymentIntent) return;
    let active = true;
    let attempts = 0;
    const verify = async () => {
      try {
        const result = await confirmCheckoutPayment(
          Number(checkoutSession),
          paymentIntent,
        );
        if (!active) return;
        if (result.status === "succeeded") {
          setConfirmation("succeeded");
          return;
        }
        if (result.status === "processing") {
          setConfirmation("processing");
          if (++attempts < 6) window.setTimeout(() => void verify(), 2000);
          return;
        }
        setConfirmation("failed");
      } catch {
        if (active) setConfirmation("failed");
      }
    };
    void verify();
    return () => {
      active = false;
    };
  }, [checkoutSession, paymentIntent]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:py-24">
      {confirmation === "confirming" || confirmation === "processing" ? (
        <LoaderCircle
          size={52}
          className="mx-auto animate-spin text-primary"
          aria-hidden="true"
        />
      ) : (
        <BadgeCheck
          size={52}
          className={`mx-auto ${
            confirmation === "succeeded" ? "text-primary" : "text-tertiary"
          }`}
          aria-hidden="true"
        />
      )}
      <h1 className="mt-5 font-heading text-3xl font-bold text-foreground">
        {confirmation === "succeeded"
          ? "Payment confirmed"
          : confirmation === "failed"
            ? "Payment confirmation needed"
            : "Confirming payment"}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {confirmation === "succeeded"
          ? "Your payment is confirmed and your order is being prepared."
          : confirmation === "failed"
            ? "We could not confirm this payment yet. Please check your Stripe payment status or contact support."
            : "We’re verifying the payment directly with Stripe."}
      </p>
      {checkoutSession && (
        <p className="mt-3 text-xs text-muted">
          Checkout reference: {checkoutSession}
        </p>
      )}
      <Link
        href="/login?redirect=/orders"
        className="mt-7 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
      >
        Login to track item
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
