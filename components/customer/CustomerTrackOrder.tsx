"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Check, Search } from "lucide-react";
import { RelativeTime } from "@/components/common/RelativeTime";
import { ServiceRefundPanel } from "@/components/customer/ServiceRefundPanel";
import { OrderStatusBadge } from "@/components/customer/CustomerOrdersPage";
import { formatMoney, trackCustomerOrder } from "@/services/customerOrders";

export function CustomerTrackOrder() {
  const router = useRouter();
  const reference = useSearchParams().get("ref")?.trim() ?? "";
  const [draft, setDraft] = useState(reference);
  const { data, isFetching, error } = useQuery({
    queryKey: ["customer-track", reference],
    queryFn: ({ signal }) => trackCustomerOrder(reference, signal),
    enabled: reference.length > 0,
    retry: false,
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = draft.trim();
    router.replace(
      value
        ? `/account/track?ref=${encodeURIComponent(value)}`
        : "/account/track",
    );
  };

  const notFound = axios.isAxiosError(error) && error.response?.status === 404;
  const lastDone = data
    ? data.steps.reduce((acc, step, index) => (step.done ? index : acc), 0)
    : 0;

  return (
    <section aria-labelledby="track-heading" className="space-y-4">
      <div>
        <h1
          id="track-heading"
          className="font-heading text-2xl font-bold text-foreground"
        >
          Track an order
        </h1>
        <p className="mt-1 text-sm text-muted">
          Enter your order reference, e.g. AYK-2026-12345.
        </p>
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Order reference"
          aria-label="Order reference"
          maxLength={50}
          className="min-h-12 min-w-0 flex-1 rounded-2xl border border-border bg-background px-4 text-sm outline-none focus:border-primary"
        />
        <button
          type="submit"
          className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          <Search size={16} aria-hidden="true" />{" "}
          <span className="hidden sm:inline">Track</span>
          <span className="sr-only sm:hidden">Track</span>
        </button>
      </form>

      {isFetching && (
        <div
          className="h-48 animate-pulse rounded-3xl bg-surface"
          role="status"
          aria-label="Loading"
        />
      )}
      {notFound && !isFetching && (
        <p
          role="alert"
          className="rounded-2xl bg-stock-low-surface p-4 text-sm text-stock-low"
        >
          We couldn’t find that order on your account.
        </p>
      )}
      {error && !notFound && !isFetching && (
        <p
          role="alert"
          className="rounded-2xl bg-stock-low-surface p-4 text-sm text-stock-low"
        >
          Tracking is unavailable right now. Please try again.
        </p>
      )}

      {data && !isFetching && (
        <div className="rounded-3xl border border-border bg-background p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-foreground">{data.reference}</p>
              <p className="text-xs text-muted">
                {formatMoney(data.total_amount, data.currency)} ·{" "}
                {data.items.length} item
                {data.items.length === 1 ? "" : "s"}
              </p>
            </div>
            <OrderStatusBadge status={data.status} />
          </div>
          {data.tracking_number && (
            <p className="mt-3 text-xs text-muted">
              Tracking number:{" "}
              <span className="font-semibold text-foreground">
                {data.tracking_number}
              </span>
            </p>
          )}

          <ServiceRefundPanel order={data} />

          <ol className="mt-6">
            {data.steps.map((step, index) => (
              <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
                {index < data.steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${
                      index < lastDone ? "bg-primary" : "bg-border"
                    }`}
                  />
                )}
                <span
                  className={`relative flex size-8 shrink-0 items-center justify-center rounded-full ${
                    step.done
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-surface text-muted"
                  }`}
                >
                  {step.done ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <span className="size-2 rounded-full bg-border" />
                  )}
                </span>
                <div className="min-w-0 pt-1">
                  <p
                    className={`text-sm font-semibold ${step.done ? "text-foreground" : "text-muted"}`}
                  >
                    {step.label}
                  </p>
                  {step.at && (
                    <RelativeTime
                      value={step.at}
                      className="text-xs text-muted"
                    />
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
