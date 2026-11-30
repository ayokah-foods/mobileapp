"use client";

import { ServiceRefundPanel } from "@/components/customer/ServiceRefundPanel";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Package, Star, Truck } from "lucide-react";
import { RelativeTime } from "@/components/common/RelativeTime";
import {
  CUSTOMER_ORDERS_PAGE_SIZE,
  fetchCustomerOrders,
  formatMoney,
  type CustomerOrder,
} from "@/services/customerOrders";

const FILTERS = [
  { value: "", label: "All" },
  { value: "active", label: "In progress" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export const ORDER_STATUS_STYLES: Record<string, string> = {
  paid: "bg-stock-medium-surface text-stock-medium",
  processing: "bg-stock-medium-surface text-stock-medium",
  shipped: "bg-primary/10 text-primary",
  delivered: "bg-stock-high-surface text-stock-high",
  cancelled: "bg-stock-low-surface text-stock-low",
  refunded: "bg-stock-low-surface text-stock-low",
  disputed: "bg-stock-low-surface text-stock-low",
};

export function OrderStatusBadge({ status }: Readonly<{ status: string }>) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
        ORDER_STATUS_STYLES[status] ?? "bg-surface text-muted"
      }`}
    >
      {status}
    </span>
  );
}

function OrderCard({ order }: Readonly<{ order: CustomerOrder }>) {
  const needsReview = order.items.some((item) => item.awaiting_review);
  return (
    <li className="rounded-3xl border border-border bg-background p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">
            {order.reference}
          </p>
          <RelativeTime
            value={order.created_at}
            className="text-xs text-muted"
          />
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <ul className="mt-4 space-y-3">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface">
              {item.image_url && (
                <Image
                  src={item.image_url}
                  alt=""
                  fill
                  sizes="56px"
                  unoptimized
                  className="object-cover"
                />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-1 text-sm font-medium text-foreground">
                {item.title}
              </span>
              <span className="text-xs text-muted">
                Qty {item.quantity} ·{" "}
                {formatMoney(item.unit_price, order.currency)}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <p className="text-sm text-muted">
          Total{" "}
          <span className="font-heading text-lg font-bold text-foreground">
            {formatMoney(order.total_amount, order.currency)}
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          {needsReview && (
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary/10 px-3 text-xs font-semibold text-primary">
              <Star size={14} aria-hidden="true" /> Review pending
            </span>
          )}
          <Link
            href={`/account/track?ref=${encodeURIComponent(order.reference)}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
          >
            <Truck size={15} aria-hidden="true" /> Track
          </Link>
        </div>
      </div>
      <ServiceRefundPanel order={order} />
    </li>
  );
}

export function CustomerOrdersPage() {
  const status = useSearchParams().get("status") ?? "";
  const query = useInfiniteQuery({
    queryKey: ["customer-orders", status],
    queryFn: ({ pageParam, signal }) =>
      fetchCustomerOrders(pageParam, status || undefined, signal),
    initialPageParam: 0,
    getNextPageParam: (last) =>
      last.offset + last.items.length < last.total
        ? last.offset + CUSTOMER_ORDERS_PAGE_SIZE
        : undefined,
  });
  const orders = query.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section aria-labelledby="orders-heading" className="space-y-4">
      <div>
        <h1
          id="orders-heading"
          className="font-heading text-2xl font-bold text-foreground"
        >
          Your orders
        </h1>
        <p className="mt-1 text-sm text-muted">
          Everything you’ve bought, newest first.
        </p>
      </div>

      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {FILTERS.map(({ value, label }) => (
          <Link
            key={label}
            href={value ? `/account/orders?status=${value}` : "/account/orders"}
            aria-current={status === value ? "page" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium ${
              status === value
                ? "border-secondary bg-secondary text-secondary-foreground"
                : "border-border bg-background text-muted hover:text-foreground"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {query.isPending ? (
        <div className="space-y-3" role="status" aria-label="Loading orders">
          {[0, 1].map((key) => (
            <div
              key={key}
              className="h-44 animate-pulse rounded-3xl bg-surface"
            />
          ))}
        </div>
      ) : query.isError ? (
        <div
          role="alert"
          className="rounded-3xl border border-border bg-background p-6 text-center text-sm"
        >
          <p className="text-muted">We couldn’t load your orders.</p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="mt-3 font-semibold text-primary underline"
          >
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-border bg-background px-6 py-14 text-center">
          <Package
            size={36}
            className="mx-auto text-muted"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-heading text-lg font-bold">
            No orders here yet
          </h2>
          <Link
            href="/items"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            Browse listings
          </Link>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
          {query.hasNextPage && (
            <button
              type="button"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
              className="mx-auto flex min-h-11 items-center rounded-xl border border-border px-5 text-sm font-semibold hover:border-primary disabled:opacity-60"
            >
              {query.isFetchingNextPage ? "Loading…" : "Load more"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
