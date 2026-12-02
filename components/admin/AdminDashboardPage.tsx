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
  ShipWheel,
  ShoppingBasket,
  Truck,
  type LucideIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { AdminSearchDemands } from "@/components/admin/AdminSearchDemands";
import {
  fetchAdminDashboardSummary,
  type AdminDashboardSummary,
} from "@/services/adminDashboard";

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
    <article className="admin-metric-card">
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
          Marketplace performance, operational risks, and cash obligations in
          the platform currency.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
          label="Checkout shipping"
          value={money(summary.metrics.shipping_collected, summary.currency)}
          detail="Shipping collected on eligible paid marketplace orders."
          icon={Truck}
        />
        <MetricCard
          label="Provider cost"
          value={money(summary.checkout_provider_cost, summary.currency)}
          detail={summary.definitions.checkout_provider_cost}
          icon={ShipWheel}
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
          label="Shipment booking failures"
          value={new Intl.NumberFormat().format(
            summary.shipping_service.booking_failures,
          )}
          detail="Failed seller-shipping booking attempts. Quotes are excluded until a booking is attempted."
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

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-background p-5 sm:p-6">
          <h3 className="font-heading text-xl font-bold">Shipping service economics</h3>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted">Shipments charged</dt>
              <dd className="mt-1 text-xl font-bold">
                {new Intl.NumberFormat().format(
                  summary.shipping_service.booked_shipments,
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Seller charges</dt>
              <dd className="mt-1 text-xl font-bold">
                {money(
                  summary.shipping_service.collected_total,
                  summary.shipping_service.currency,
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Provider cost</dt>
              <dd className="mt-1 text-xl font-bold">
                {money(
                  summary.shipping_service.provider_cost,
                  summary.shipping_service.currency,
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Service revenue</dt>
              <dd className="mt-1 text-xl font-bold text-primary">
                {money(
                  summary.shipping_service.service_revenue,
                  summary.shipping_service.currency,
                )}
              </dd>
            </div>
          </dl>
        </div>
        <div id="moderation" className="rounded-2xl border border-border bg-background p-5 sm:p-6">
          <h3 className="font-heading text-xl font-bold">Metric definitions</h3>
          <dl className="mt-4 space-y-4">
            {Object.entries(summary.definitions).map(([key, definition]) => (
              <div key={key}>
                <dt className="text-sm font-semibold capitalize">
                  {key.replaceAll("_", " ")}
                </dt>
                <dd className="mt-1 text-xs leading-5 text-muted">
                  {definition}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div id="search-demand">
        <AdminSearchDemands />
      </div>
    </section>
  );
}
