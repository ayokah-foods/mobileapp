"use client";

import { useCallback, useState } from "react";
import { ShieldCheck, Wallet } from "lucide-react";
import SellerIdentityVerificationPage from "@/components/seller/SellerIdentityVerificationPage";
import SellerPayoutSettingsPage from "@/components/seller/SellerPayoutSettingsPage";

export function SellerVerificationPayoutFlow() {
  const [activeStep, setActiveStep] = useState<"identity" | "payout">(
    "identity",
  );
  const handleStatusLoaded = useCallback(
    (status: "unsubmitted" | "pending" | "approved" | "rejected") => {
      if (status === "pending" || status === "approved") {
        setActiveStep("payout");
      }
    },
    [],
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-7 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-3">
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
          <ShieldCheck size={14} aria-hidden="true" />
          Seller verification
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Secure your identity and payouts.
        </h1>
        <p className="text-sm leading-6 text-muted">
          Complete these steps before receiving seller earnings.
        </p>
      </header>

      <ol
        aria-label="Seller verification progress"
        className="grid grid-cols-2 gap-2"
      >
        <li
          aria-current={activeStep === "identity" ? "step" : undefined}
          className={`rounded-2xl border p-3 ${
            activeStep === "identity"
              ? "border-primary bg-primary/10"
              : "border-border bg-surface"
          }`}
        >
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              activeStep === "identity"
                ? "bg-primary text-primary-foreground"
                : "bg-surface text-muted"
            }`}
          >
            <ShieldCheck size={17} aria-hidden="true" />
          </span>
          <span className="mt-2 block text-xs font-semibold text-foreground">
            Your identity
          </span>
          <span className="mt-0.5 hidden text-[11px] leading-4 text-muted sm:block">
            Verify the seller behind the shop
          </span>
        </li>
        <li
          aria-current={activeStep === "payout" ? "step" : undefined}
          className={`rounded-2xl border p-3 ${
            activeStep === "payout"
              ? "border-primary bg-primary/10"
              : "border-border bg-background"
          }`}
        >
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              activeStep === "payout"
                ? "bg-primary text-primary-foreground"
                : "bg-surface text-muted"
            }`}
          >
            <Wallet size={17} aria-hidden="true" />
          </span>
          <span className="mt-2 block text-xs font-semibold text-foreground">
            Your payouts
          </span>
          <span className="mt-0.5 hidden text-[11px] leading-4 text-muted sm:block">
            Match the account receiving earnings
          </span>
        </li>
      </ol>

      {activeStep === "identity" ? (
        <SellerIdentityVerificationPage
          embedded
          onStatusLoaded={handleStatusLoaded}
          onCompleted={() => setActiveStep("payout")}
        />
      ) : (
        <SellerPayoutSettingsPage embedded />
      )}
    </div>
  );
}
