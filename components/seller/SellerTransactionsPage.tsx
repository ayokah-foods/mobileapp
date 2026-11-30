"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgePercent,
  BanknoteArrowUp,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
  ShoppingBasket,
  Truck,
} from "lucide-react";
import {
  fetchSellerTransactionReport,
  type SellerTransactionReport,
  type SellerTransactionRow,
  type SellerTransactionSection,
  type SellerTransactionSummary,
} from "@/services/sellerTransactions";
import SellerWithdrawalPanel from "./SellerWithdrawalPanel";

const SECTION_DETAILS: Record<
  SellerTransactionSection,
  { title: string; description: string }
> = {
  overview: {
    title: "Transactions overview",
    description:
      "Review paid item sales, discounts, delivery charges, recorded commissions, and payouts.",
  },
  sales: {
    title: "Item sales",
    description: "Paid order lines from your shop, including the net item total.",
  },
  commissions: {
    title: "Commissions",
    description: "Commission entries posted to your seller wallet ledger.",
  },
  delivery: {
    title: "Delivery fees",
    description: "Delivery charges recorded on paid orders containing your items.",
  },
  discounts: {
    title: "Discounted items",
    description: "Item-level discounts applied to your listings at checkout.",
  },
  payouts: {
    title: "Payout activity",
    description: "Withdrawals recorded against your seller wallet.",
  },
};

const REPORT_LINKS: {
  label: string;
  href: string;
  icon: typeof ShoppingBasket;
}[] = [
  { label: "Overview", href: "/seller/transactions", icon: PackageCheck },
  { label: "Item sales", href: "/seller/transactions/sales", icon: ShoppingBasket },
  {
    label: "Commissions",
    href: "/seller/transactions/commissions",
    icon: BanknoteArrowUp,
  },
  { label: "Delivery fees", href: "/seller/transactions/delivery", icon: Truck },
  {
    label: "Discounted items",
    href: "/seller/transactions/discounts",
    icon: BadgePercent,
  },
  {
    label: "Payout activity",
    href: "/seller/transactions/payouts",
    icon: BanknoteArrowUp,
  },
];

function formatCurrency(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch (error) {
    if (error instanceof RangeError) return `${currency} ${value.toFixed(2)}`;
    throw error;
  }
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

function summaryCards(summary: SellerTransactionSummary) {
  return [
    { label: "Gross item sales", value: summary.gross_item_sales },
    { label: "Item discounts", value: summary.item_discounts },
    { label: "Net item sales", value: summary.net_item_sales },
    { label: "Delivery charged", value: summary.delivery_fees_charged },
    { label: "Recorded commissions", value: summary.recorded_commissions },
    { label: "Completed payouts", value: summary.completed_payouts },
  ];
}

function TransactionRows({
  section,
  rows,
}: {
  section: SellerTransactionSection;
  rows: SellerTransactionRow[];
}) {
  if (section === "commissions" || section === "payouts") {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-155 text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Reference</th>
              <th className="px-4 py-3 font-semibold">Details</th>
              <th className="px-4 py-3 text-right font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="whitespace-nowrap px-4 py-3 text-muted">
                  {formatDate(row.created_at)}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-foreground">
                  {row.reference}
                </td>
                <td className="px-4 py-3 text-foreground">
                  {row.title || (section === "commissions" ? "Commission" : "Payout")}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-foreground">
                  {formatCurrency(row.amount ?? 0, row.currency)}
                </td>
                <td className="px-4 py-3 capitalize text-muted">{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (section === "delivery") {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-140 text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 text-right font-semibold">
                Customer charge
              </th>
              <th className="px-4 py-3 font-semibold">Payment status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="whitespace-nowrap px-4 py-3 text-muted">
                  {formatDate(row.created_at)}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-foreground">
                  {row.reference}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-foreground">
                  {formatCurrency(row.amount ?? 0, row.currency)}
                </td>
                <td className="px-4 py-3 capitalize text-muted">{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (section === "discounts") {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-180 text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Item</th>
              <th className="px-4 py-3 font-semibold">Order / code</th>
              <th className="px-4 py-3 text-right font-semibold">Gross</th>
              <th className="px-4 py-3 text-right font-semibold">Discount</th>
              <th className="px-4 py-3 text-right font-semibold">Net item total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="whitespace-nowrap px-4 py-3 text-muted">
                  {formatDate(row.created_at)}
                </td>
                <td className="px-4 py-3 text-foreground">
                  {row.title} <span className="text-muted">× {row.quantity}</span>
                </td>
                <td className="px-4 py-3 text-xs text-muted">
                  <span className="block font-mono text-foreground">{row.reference}</span>
                  {row.promo_code ?? "Promo code"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-muted">
                  {formatCurrency(row.gross_total ?? 0, row.currency)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-primary">
                  {formatCurrency(row.discount_amount ?? 0, row.currency)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-foreground">
                  {formatCurrency(row.net_total ?? 0, row.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-190 text-left text-sm">
        <thead className="border-b border-border text-xs uppercase text-muted">
          <tr>
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 font-semibold">Item</th>
            <th className="px-4 py-3 font-semibold">Order</th>
            <th className="px-4 py-3 text-right font-semibold">Gross</th>
            <th className="px-4 py-3 text-right font-semibold">Discount</th>
            <th className="px-4 py-3 text-right font-semibold">Net item total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="whitespace-nowrap px-4 py-3 text-muted">
                {formatDate(row.created_at)}
              </td>
              <td className="px-4 py-3 text-foreground">
                {row.title} <span className="text-muted">× {row.quantity}</span>
              </td>
              <td className="px-4 py-3 font-mono text-xs text-foreground">
                {row.reference}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right text-muted">
                {formatCurrency(row.gross_total ?? 0, row.currency)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right text-muted">
                {formatCurrency(row.discount_amount ?? 0, row.currency)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-foreground">
                {formatCurrency(row.net_total ?? 0, row.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SellerTransactionsPage({
  section,
}: {
  section: SellerTransactionSection;
}) {
  const [report, setReport] = useState<SellerTransactionReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const pageSize = 25;

  useEffect(() => {
    const controller = new AbortController();
    void fetchSellerTransactionReport(section, offset, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setReport(data);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "We could not load your transaction report.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadAttempt, offset, section]);

  const details = SECTION_DETAILS[section];

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6">
      <header>
        <h1 className="mt-1 font-heading text-2xl font-bold text-foreground sm:text-3xl">
          {details.title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          {details.description}
        </p>
      </header>

      <nav
        aria-label="Transaction reports"
        className="flex gap-2 overflow-x-auto border-b border-border pb-3"
      >
        {REPORT_LINKS.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={
              href === `/seller/transactions${section === "overview" ? "" : `/${section}`}`
                ? "page"
                : undefined
            }
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary aria-[current=page]:border-primary aria-[current=page]:bg-primary/5 aria-[current=page]:text-primary"
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-foreground">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              setLoadAttempt((attempt) => attempt + 1);
            }}
            className="min-h-10 rounded-lg px-3 font-semibold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Try again
          </button>
        </div>
      )}

      {(section === "overview" || section === "payouts") && (
        <SellerWithdrawalPanel />
      )}

      <section aria-label="Financial summary" className="space-y-4">
        {loading && !report ? (
          <div className="rounded-2xl border border-border bg-background p-6 text-sm text-muted">
            Loading transaction summary…
          </div>
        ) : report?.summaries.length ? (
          report.summaries.map((summary) => (
            <div
              key={summary.currency}
              className="rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5"
            >
              <h2 className="mb-4 text-sm font-semibold text-foreground">
                Summary · {summary.currency} · {summary.paid_orders} paid order(s)
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {summaryCards(summary).map((card) => (
                  <div
                    key={card.label}
                    className="rounded-xl border border-border bg-surface p-4"
                  >
                    <p className="text-xs font-medium text-muted">{card.label}</p>
                    <p className="mt-2 font-heading text-lg font-bold text-foreground">
                      {formatCurrency(card.value, summary.currency)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-border bg-background p-5 text-sm text-muted">
            No paid-order financial activity is available yet.
          </div>
        )}
      </section>

      {section === "commissions" && report && (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm leading-6 text-muted">
          {report.commission_note}
        </p>
      )}
      {section === "delivery" && (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm leading-6 text-muted">
          These are delivery charges recorded on paid orders. They are customer
          charges, not an estimate of seller net earnings or courier
          settlement.
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border p-4 sm:p-5">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">
              {section === "overview" ? "Recent item sales" : details.title}
            </h2>
            <p className="mt-1 text-xs text-muted">
              {report?.total ?? 0} transaction record(s)
            </p>
          </div>
          {loading && (
            <span className="text-xs text-muted" role="status">
              Updating…
            </span>
          )}
        </div>
        {loading && !report ? (
          <p className="p-6 text-sm text-muted">Loading transactions…</p>
        ) : report?.items.length ? (
          <TransactionRows section={section} rows={report.items} />
        ) : (
          <p className="p-6 text-sm text-muted">
            No {section === "overview" ? "sales" : details.title.toLowerCase()}{" "}
            have been recorded yet.
          </p>
        )}
        <div className="flex items-center justify-between border-t border-border p-4">
          <span className="text-xs text-muted">
            {report?.total
              ? `${offset + 1}–${Math.min(offset + pageSize, report.total)} of ${report.total}`
              : "No results"}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setOffset((current) => Math.max(0, current - pageSize));
              }}
              disabled={offset === 0 || loading}
              aria-label="Previous transaction page"
              className="inline-flex size-10 items-center justify-center rounded-lg border border-border text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setOffset((current) => current + pageSize);
              }}
              disabled={!report || offset + pageSize >= report.total || loading}
              aria-label="Next transaction page"
              className="inline-flex size-10 items-center justify-center rounded-lg border border-border text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
