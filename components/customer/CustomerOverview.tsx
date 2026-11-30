"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  PackageCheck,
  ShoppingBag,
  Star,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import {
  fetchCustomerOrderSummary,
  formatMoney,
} from "@/services/customerOrders";

function Stat({
  icon: Icon,
  label,
  value,
  href,
}: Readonly<{
  icon: LucideIcon;
  label: string;
  value: number | string;
  href: string;
}>) {
  return (
    <Link
      href={href}
      className="group flex min-w-0 flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary/20 text-[#f4b66a]">
        <Icon size={18} aria-hidden="true" />
      </span>
      <span className="font-heading text-3xl font-bold leading-none tabular-nums">
        {value}
      </span>
      <span className="flex items-center justify-between gap-2 text-xs text-white/70">
        <span className="truncate">{label}</span>
        <ArrowRight
          size={14}
          className="shrink-0 transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}

export function CustomerOverview() {
  const { currentUser } = useMarketplaceCommerce();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["customer-order-summary"],
    queryFn: ({ signal }) => fetchCustomerOrderSummary(signal),
  });

  const firstName = currentUser?.name?.trim().split(/\s+/)[0];

  return (
    <section aria-labelledby="overview-heading" className="space-y-4">
      <div className="relative overflow-hidden rounded-[2rem] bg-secondary p-5 text-secondary-foreground shadow-xl shadow-primary/10 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-primary/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-10 size-56 rounded-full bg-tertiary/25 blur-3xl"
        />

        <div className="relative">

          <h1
            id="overview-heading"
            className="mt-0.5 font-heading text-2xl font-bold sm:text-3xl"
          >
            {firstName ? `Hello, ${firstName}` : "Welcome back"}
          </h1>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-medium text-white/70">
                <Wallet size={15} aria-hidden="true" /> Total spent
              </p>
              {isPending ? (
                <div className="mt-2 h-10 w-44 animate-pulse rounded-xl bg-white/10" />
              ) : isError ? (
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="mt-2 text-sm font-semibold text-[#f4b66a] underline"
                >
                  Couldn’t load — retry
                </button>
              ) : data.total_spent.length === 0 ? (
                <p className="mt-1 font-heading text-4xl font-bold sm:text-5xl">
                  £0.00
                </p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {data.total_spent.map(({ currency, amount }) => (
                    <li
                      key={currency}
                      className="truncate font-heading text-4xl font-bold tabular-nums sm:text-5xl"
                    >
                      {formatMoney(amount, currency)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link
              href="/items"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Keep shopping <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat
              icon={ShoppingBag}
              label="Total orders"
              value={data?.total_orders ?? "–"}
              href="/account/orders"
            />
            <Stat
              icon={Truck}
              label="On the way"
              value={data?.active_orders ?? "–"}
              href="/account/orders?status=active"
            />
            <Stat
              icon={PackageCheck}
              label="Delivered"
              value={data?.delivered_orders ?? "–"}
              href="/account/orders?status=delivered"
            />
            <Stat
              icon={Star}
              label="Awaiting review"
              value={data?.awaiting_review_orders ?? "–"}
              href="/account/orders?status=delivered"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
