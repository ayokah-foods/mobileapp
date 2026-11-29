"use client";

import axios from "axios";
import {
  BadgeCheck,
  CircleDollarSign,
  Clock3,
  Package,
  PackageArrowBendUpLeft,
  ShoppingBasket,
  Truck,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import StatsCarousel, { type StatCardData } from "@/components/common/StatsCarousel";
import { fetchSellerOrderSummary, type SellerOrderSummary } from "@/services/sellerOrders";

type CurrencySummary = SellerOrderSummary["currencies"][number];
type AmountKey = Exclude<keyof CurrencySummary, "currency">;

function amountsFor(
  currencies: CurrencySummary[] | undefined,
  key: AmountKey,
): NonNullable<StatCardData["amounts"]> {
  if (!currencies) return [];
  if (currencies.length === 0) return [{ label: "Item value", value: "—" }];
  return currencies.map((amount) => ({
    label: `Item value · ${amount.currency}`,
    value: typeof amount[key] === "number"
      ? new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: amount.currency,
        currencyDisplay: currencies.length > 1 ? "code" : "symbol",
      }).format(amount[key])
      : "Unavailable",
  }));
}

export default function SellerOrderStats({ mode }: { mode: "orders" | "returns" }) {
  const [summary, setSummary] = useState<SellerOrderSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchSellerOrderSummary(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setSummary(result);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        const detail: unknown = axios.isAxiosError(requestError) ? requestError.response?.data?.detail : null;
        setError(typeof detail === "string" ? detail : "Could not load the order overview. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm">
        <p className="text-foreground">{error}</p>
        <button type="button" className="mt-2 font-semibold text-primary hover:underline" onClick={() => {
          setError(null);
          setLoading(true);
          setAttempt((value) => value + 1);
        }}>Try again</button>
      </div>
    );
  }

  const count = (value: number | undefined) => value === undefined ? "—" : new Intl.NumberFormat().format(value);
  const cards: StatCardData[] = mode === "orders" ? [
    { label: "Total orders", value: count(summary?.order_count), detail: "Orders containing your items", icon: ShoppingBasket, amounts: amountsFor(summary?.currencies, "order_item_value") },
    { label: "Sold orders", value: count(summary?.sold_orders), detail: "Paid orders with active items", icon: CircleDollarSign, amounts: amountsFor(summary?.currencies, "sold_item_value") },
    { label: "Pending orders", value: count(summary?.pending_orders), detail: "Orders with pending items", icon: Clock3, amounts: amountsFor(summary?.currencies, "pending_item_value") },
    { label: "Processing orders", value: count(summary?.processing_orders), detail: "Orders with items in processing", icon: Package, amounts: amountsFor(summary?.currencies, "processing_item_value") },
    { label: "Shipped orders", value: count(summary?.shipped_orders), detail: "Orders with shipped or ready-for-pickup items", icon: Truck, amounts: amountsFor(summary?.currencies, "shipped_item_value") },
    { label: "Delivered orders", value: count(summary?.delivered_orders), detail: "Orders with delivered or collected items", icon: BadgeCheck, amounts: amountsFor(summary?.currencies, "delivered_item_value") },
    { label: "Cancelled orders", value: count(summary?.cancelled_orders), detail: "Orders with cancelled items", icon: XCircle, amounts: amountsFor(summary?.currencies, "cancelled_item_value") },
    { label: "Refunded orders", value: count(summary?.refunded_orders), detail: "Orders with refunded items", icon: PackageArrowBendUpLeft, amounts: amountsFor(summary?.currencies, "refunded_item_value") },
  ] : [
    { label: "Refunded orders", value: count(summary?.refunded_orders), detail: "Recorded item value, not necessarily the refund paid", icon: PackageArrowBendUpLeft, amounts: amountsFor(summary?.currencies, "refunded_item_value") },
    { label: "Refunded units", value: count(summary?.refunded_units), detail: "Quantity of items marked refunded", icon: Package },
  ];

  return (
    <StatsCarousel
      title={mode === "orders" ? "Order overview" : "Refund overview"}
      description={mode === "orders"
        ? "Across all your orders. Values exclude shipping; mixed orders can appear in multiple counts."
        : "Item values, not necessarily refunds paid. Return requests are unavailable."}
      cards={cards}
      loading={loading}
      showDetails={false}
    />
  );
}
