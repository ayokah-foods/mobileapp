"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

function CheckoutPageContent() {
  const searchParams = useSearchParams();
  const buyNowSlug = searchParams.get("slug") ?? undefined;
  const shopSlug = searchParams.get("shop") ?? undefined;
  const currency = searchParams.get("currency") ?? undefined;

  return (
    <CheckoutClient
      key={`${buyNowSlug ?? ""}:${shopSlug ?? ""}:${currency ?? ""}:${searchParams.get("quantity") ?? ""}:${searchParams.get("attributes") ?? ""}`}
      buyNowSlug={buyNowSlug}
      shopSlug={shopSlug}
      currency={currency}
      quantity={searchParams.get("quantity") ?? undefined}
      attributes={searchParams.get("attributes") ?? undefined}
    />
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted">
          Preparing checkout…
        </div>
      }
    >
      <CheckoutPageContent />
    </Suspense>
  );
}
