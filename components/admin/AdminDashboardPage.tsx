"use client";

import { useEffect, useState, type ReactNode } from "react";
import axios from "axios";
import {
  BadgePoundSterling,
  BanknoteArrowUp,
  CircleAlert,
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
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <article className="admin-metric-card w-64 shrink-0 snap-start sm:w-72">
      <span className="admin-metric-card__icon">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-medium text-muted">{label}</p>
      <div className="admin-metric-card__value">{value}</div>
      <p className="mt-2 text-xs leading-5 text-muted">{detail}</p>
    </article>
  );
}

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
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-primary"
      >
        <MetricCard
          label="Paid orders"
          value={new Intl.NumberFormat().format(summary.metrics.paid_orders)}
          detail={summary.definitions.paid_orders}
          icon={ShoppingBasket}
        />
        <MetricCard
          label="Merchandise GMV"
          value={money(summary.metrics.gmv, summary.currency)}
          detail={summary.definitions.gmv}
          icon={BadgePoundSterling}
        />
        <MetricCard
          label="Platform commission"
          value={money(summary.metrics.commission, summary.currency)}
          detail={summary.definitions.platform_commission}
          icon={Receipt}
        />
        <MetricCard
          label="Refunds"
          value={
            <div>
              {money(summary.metrics.refund_amount, summary.currency)}
              <p className="mt-1 text-base font-medium text-muted">
                {new Intl.NumberFormat().format(
                  summary.metrics.refund_count,
                )}{" "}
                completed
              </p>
            </div>
          }
          detail={summary.definitions.refunds}
          icon={RotateCcw}
        />
        <MetricCard
          label="Pending payouts"
          value={
            <div>
              <p>
                {new Intl.NumberFormat().format(
                  summary.metrics.pending_payout_count,
                )}
              </p>
              <div className="mt-1 text-base font-medium text-muted">
                {money(
                  summary.metrics.pending_payout_amount,
                  summary.currency,
                )}
              </div>
            </div>
          }
          detail={summary.definitions.pending_payouts}
          icon={BanknoteArrowUp}
        />
        <MetricCard
          label="Failed payments"
          value={
            <div>
              <p>
                {new Intl.NumberFormat().format(
                  summary.metrics.failed_payment_count,
                )}
              </p>
              <div className="mt-1 text-base font-medium text-muted">
                {money(
                  summary.metrics.failed_payment_amount,
                  summary.currency,
                )}
              </div>
            </div>
          }
          detail={summary.definitions.failed_payments}
          icon={CircleAlert}
        />
        <MetricCard
          label="Items awaiting moderation"
          value={new Intl.NumberFormat().format(
            summary.items_awaiting_moderation,
          )}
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
