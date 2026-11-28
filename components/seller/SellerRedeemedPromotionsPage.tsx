"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { BadgeCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/common";
import {
  fetchSellerPromotionRedemptions,
  type PromotionRedemption,
} from "@/services/promotions";

const PAGE_SIZE = 25;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return error instanceof Error
    ? error.message
    : "Redeemed promotions could not be loaded.";
}

function formatCurrency(value: number, currency: string): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export default function SellerRedeemedPromotionsPage() {
  const [redemptions, setRedemptions] = useState<PromotionRedemption[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSellerPromotionRedemptions(PAGE_SIZE, offset)
      .then((page) => {
        if (!active) return;
        setRedemptions(page.items);
        setTotal(page.total);
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [offset]);

  const goToOffset = (nextOffset: number) => {
    setLoading(true);
    setError(null);
    setOffset(nextOffset);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <header>
        <p className="text-sm font-semibold text-primary">Seller tools</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-foreground sm:text-3xl">
          Redeemed promotions
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Successful promo-code redemptions for your shop, with the customer
          email and discount recorded at checkout.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-foreground"
        >
          {error}
        </p>
      )}

      <section
        aria-label="Redeemed promotion records"
        className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm"
      >
        {loading ? (
          <p className="p-6 text-sm text-muted">Loading redeemed promotions…</p>
        ) : redemptions.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-border bg-surface text-xs uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Redeemed</th>
                    <th className="px-4 py-3 font-semibold">Campaign</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Order</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Discount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {redemptions.map((redemption) => (
                    <tr key={redemption.id}>
                      <td className="whitespace-nowrap px-4 py-4 text-muted">
                        {formatDate(redemption.redeemed_at)}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-foreground">
                          {redemption.campaign_name}
                        </p>
                        <p className="mt-1 font-mono text-xs font-semibold text-primary">
                          {redemption.promo_code}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-foreground">
                          {redemption.customer_email}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {redemption.user_id === null
                            ? "Guest checkout"
                            : "Registered customer"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-foreground">
                        {redemption.order_id === null
                          ? "—"
                          : `Order #${redemption.order_id}`}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-foreground">
                        {formatCurrency(
                          redemption.discount_amount,
                          redemption.currency,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">
                Showing {offset + 1}–{offset + redemptions.length} of {total}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={offset === 0}
                  onClick={() => goToOffset(Math.max(0, offset - PAGE_SIZE))}
                  aria-label="Previous redeemed promotions page"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={offset + redemptions.length >= total}
                  onClick={() => goToOffset(offset + PAGE_SIZE)}
                  aria-label="Next redeemed promotions page"
                >
                  Next
                  <ChevronRight size={16} aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="px-6 py-12 text-center">
            <BadgeCheck
              size={30}
              className="mx-auto text-primary"
              aria-hidden="true"
            />
            <p className="mt-3 font-semibold text-foreground">
              No redeemed promotions yet
            </p>
            <p className="mt-1 text-sm text-muted">
              Redemptions will appear here after a customer completes payment
              with one of your promo codes.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
