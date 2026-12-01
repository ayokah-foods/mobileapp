"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { LoaderCircle, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  getMySellerShop,
  hasRequiredSellerShopDetails,
} from "@/services/sellerOnboarding";

type CheckState = "checking" | "allowed" | "error";

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "We could not verify your shop setup. Please try again.";
}

export function RequireCompleteSellerShop({
  children,
}: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const [checkState, setCheckState] = useState<CheckState>("checking");
  const [checkError, setCheckError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    void getMySellerShop()
      .then((shop) => {
        if (!active) return;
        if (!hasRequiredSellerShopDetails(shop)) {
          router.replace("/onboarding/seller");
          return;
        }
        setCheckState("allowed");
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          router.replace("/onboarding/seller");
          return;
        }
        const message = getErrorMessage(error);
        console.error("Could not verify required seller shop details.", error);
        setCheckError(message);
        setCheckState("error");
      });

    return () => {
      active = false;
    };
  }, [retryCount, router]);

  if (checkState === "allowed") return children;

  if (checkState === "error") {
    return (
      <section
        className="mx-auto my-12 max-w-lg space-y-4 rounded-3xl border border-border bg-surface p-6 text-center sm:p-8"
        aria-labelledby="seller-shop-check-error"
      >
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-tertiary/10 text-tertiary">
          <ShieldAlert size={24} aria-hidden="true" />
        </span>
        <div>
          <h1
            id="seller-shop-check-error"
            className="font-heading text-xl font-bold text-foreground"
          >
            Shop setup check unavailable
          </h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-muted">
            {checkError}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setCheckState("checking");
            setCheckError(null);
            setRetryCount((count) => count + 1);
          }}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Retry
        </Button>
      </section>
    );
  }

  return (
    <div
      className="flex min-h-[50dvh] items-center justify-center gap-3 text-sm font-medium text-muted"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <LoaderCircle
        size={20}
        className="animate-spin text-primary"
        aria-hidden="true"
      />
      Checking your shop setup…
    </div>
  );
}
