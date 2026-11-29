"use client";

import axios from "axios";
import { ArrowLeft, ChevronLeft, ChevronRight, PackageArrowBendUpLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import SellerOrderStats from "@/components/seller/SellerOrderStats";
import { fetchSellerOrders, type SellerOrderPage } from "@/services/sellerOrders";

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && typeof error.response?.data?.detail === "string") {
    return error.response.data.detail;
  }
  return error instanceof Error ? error.message : "Could not load orders. Please try again.";
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

export default function SellerReturnsPage() {
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<SellerOrderPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchSellerOrders(offset, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setPage(result);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [offset, reload]);

  function changePage(nextOffset: number) {
    setLoading(true);
    setError(null);
    setOffset(nextOffset);
  }

  const refundedOrders = page?.items
    .map((order) => ({
      ...order,
      refundedItems: order.items.filter((item) => item.status === "refunded"),
    }))
    .filter((order) => order.refundedItems.length > 0) ?? [];

  return (
    <div className="space-y-6">
      <header>
        <Link href="/seller/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to orders
        </Link> 
      </header>

      <SellerOrderStats mode="returns" />

      <section aria-label="Refunded orders" className="space-y-4">
        {loading && <p role="status" className="text-sm text-muted">Loading orders…</p>}
        {!loading && error && (
          <div role="alert" className="rounded-2xl border border-border bg-background p-5 text-sm">
            <p>{error}</p>
            <button type="button" className="mt-3 font-semibold text-primary" onClick={() => {
              setError(null);
              setLoading(true);
              setReload((value) => value + 1);
            }}>
              Try again
            </button>
          </div>
        )}
        {!loading && !error && page && (
          <>
            {refundedOrders.length === 0 ? (
              <div className="rounded-2xl border border-border bg-background p-8 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <PackageArrowBendUpLeft size={22} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-semibold text-foreground">No refunded items on this page</h3>
                <p className="mt-1 text-sm text-muted">
                  {page.total === 0
                    ? "You have no orders yet."
                    : "Check the other order pages for refunded items."}
                </p>
              </div>
            ) : (
              refundedOrders.map((order) => (
                <article key={order.id} className="rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-foreground">{order.reference}</h3>
                      <p className="mt-1 text-xs text-muted">Ordered {formatDate(order.created_at)}</p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                      Refunded
                    </span>
                  </div>
                  <ul className="mt-4 divide-y divide-border border-t border-border">
                    {order.refundedItems.map((item) => (
                      <li key={item.id} className="flex items-start justify-between gap-3 py-3 text-sm last:pb-0">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{item.title}</p>
                          {item.sku && <p className="mt-1 text-xs text-muted">SKU: {item.sku}</p>}
                        </div>
                        <span className="shrink-0 text-muted">Qty {item.quantity}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))
            )}
            {(page.total > 0 || offset > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="button" className={buttonClass} disabled={offset === 0} onClick={() => changePage(Math.max(0, offset - page.limit))}>
                  <ChevronLeft size={16} aria-hidden="true" /> Previous
                </button>
                <span className="text-sm text-muted">
                  {page.items.length > 0
                    ? `Orders ${page.offset + 1}–${Math.min(page.offset + page.items.length, page.total)} of ${page.total}`
                    : `No orders on this page · ${page.total} total`}
                </span>
                <button type="button" className={buttonClass} disabled={page.offset + page.limit >= page.total} onClick={() => changePage(offset + page.limit)}>
                  Next <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
