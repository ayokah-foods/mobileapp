"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  BadgePoundSterling,
  BanknoteArrowUp,
  CircleAlert,
  Info,
  PackageCheck,
  Receipt,
  RotateCcw,
  ShoppingBasket,
  type LucideIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { AdminRecentOrders } from "@/components/admin/AdminRecentOrders";
import { DonutChart } from "@/components/admin/DonutChart";
import {
  fetchAdminDashboardSummary,
  type AdminDashboardSummary,
} from "@/services/adminDashboard";

const USER_ROLES = [
  { key: "customer", label: "Customers", color: "#2563eb" },
  { key: "seller", label: "Sellers", color: "#16a34a" },
  { key: "staff", label: "Staff", color: "#f59e0b" },
  { key: "admin", label: "Admins", color: "#9333ea" },
];

const ORDER_STATUSES = [
  { key: "pending", label: "Pending", color: "#94a3b8" },
  { key: "processing", label: "Processing", color: "#0ea5e9" },
  { key: "shipped", label: "Shipped", color: "#f59e0b" },
  { key: "delivered", label: "Delivered", color: "#16a34a" },
  { key: "cancelled", label: "Cancelled", color: "#ef4444" },
  { key: "refunded", label: "Refunded", color: "#9333ea" },
  { key: "disputed", label: "Disputed", color: "#ec4899" },
];

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      currencyDisplay: "code",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function MetricCard({
  label,
  amount,
  count,
  detail,
  icon: Icon,
}: {
  label: string;
  amount?: string;
  count?: string;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <article className="group relative w-60 shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-background p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-64">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary/5 transition-transform duration-500 group-hover:scale-150 motion-reduce:transition-none"
      />
      <div className="relative flex items-start justify-between">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <span className="group/tip">
          <button
            type="button"
            aria-label={`About ${label}`}
            className="inline-flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Info className="size-4" aria-hidden="true" />
          </button>
          <span
            role="tooltip"
            className="pointer-events-none absolute inset-0 z-10 flex items-center rounded-2xl bg-foreground p-4 text-xs leading-5 text-background opacity-0 transition-opacity duration-200 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100"
          >
            {detail}
          </span>
        </span>
      </div>
      <p className="relative mt-4 text-sm font-medium text-muted">{label}</p>
      <p className="relative mt-1 break-words font-heading text-3xl font-bold leading-tight tracking-tight">
        {amount ?? count}
      </p>
      <div className="relative mt-3 h-6">
        {amount && count ? (
          <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
            {count}
          </span>
        ) : null}
      </div>
    </article>
  );
}

const num = (value: number) => new Intl.NumberFormat().format(value);

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchAdminDashboardSummary()
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        const detail = axios.isAxiosError(reason)
          ? reason.response?.data?.detail
          : null;
        toast.error(
          typeof detail === "string"
            ? detail
            : "Could not load the operations dashboard.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
        <div className="h-20 animate-pulse rounded-2xl bg-background" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="h-40 animate-pulse rounded-2xl bg-background"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <section className="mx-auto w-full max-w-4xl p-6">
        <p className="rounded-2xl border border-border bg-background p-6 text-sm text-muted">
          Dashboard data is unavailable. Refresh the page to retry.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
          Operations
        </p>
        <h2 className="mt-1 font-heading text-3xl font-bold">Admin dashboard</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          Marketplace performance and cash obligations in the platform currency.
        </p>
      </header>

      <div
        role="region"
        aria-label="Key metrics"
        tabIndex={0}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 pt-2 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-primary"
      >

        <MetricCard
          label="Merchandise GMV"
          amount={money(summary.metrics.gmv, summary.currency)}
          detail={summary.definitions.gmv}
          count={`${num(summary.metrics.paid_orders)} orders`}
          icon={BadgePoundSterling}
        />
        <MetricCard
          label="Platform commission"
          amount={money(summary.metrics.commission, summary.currency)}
          detail={summary.definitions.platform_commission}
          icon={Receipt}
        />
        <MetricCard
          label="Refunds"
          amount={money(summary.metrics.refund_amount, summary.currency)}
          count={`${num(summary.metrics.refund_count)} completed`}
          detail={summary.definitions.refunds}
          icon={RotateCcw}
        />
        <MetricCard
          label="Pending payouts"
          amount={money(summary.metrics.pending_payout_amount, summary.currency)}
          count={`${num(summary.metrics.pending_payout_count)} requests`}
          detail={summary.definitions.pending_payouts}
          icon={BanknoteArrowUp}
        />
        <MetricCard
          label="Failed payments"
          amount={money(summary.metrics.failed_payment_amount, summary.currency)}
          count={`${num(summary.metrics.failed_payment_count)} payments`}
          detail={summary.definitions.failed_payments}
          icon={CircleAlert}
        />
        <MetricCard
          label="Items awaiting moderation"
          count={num(summary.items_awaiting_moderation)}
          detail={summary.definitions.items_awaiting_moderation}
          icon={PackageCheck}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-background p-5 sm:p-6">
          <h3 className="font-heading text-xl font-bold">Users by role</h3>
          <div className="mt-5">
            <DonutChart
              ariaLabel="Users by role"
              totalLabel="Total users"
              segments={USER_ROLES.map((role) => ({
                ...role,
                value: summary.users_by_role?.[role.key] ?? 0,
              }))}
            />
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-background p-5 sm:p-6">
          <h3 className="font-heading text-xl font-bold">Orders by status</h3>
          <div className="mt-5">
            <DonutChart
              ariaLabel="Orders by status"
              totalLabel="Total orders"
              segments={ORDER_STATUSES.map((status) => ({
                ...status,
                value: summary.orders_by_status?.[status.key] ?? 0,
              }))}
            />
          </div>
        </section>
      </div>
      <AdminRecentOrders />
    </section>
  );
}
