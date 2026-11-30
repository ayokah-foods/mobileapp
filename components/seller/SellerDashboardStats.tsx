"use client";

import { useEffect, useState } from "react";
import {
  Clock,
  MessageSquareText,
  Package,
  PoundSterling,
  ShoppingBasket,
  Star,
  TrendingUp,
} from "lucide-react";
import StatsCarousel, { type StatCardData } from "@/components/common/StatsCarousel";
import {
  fetchSellerDashboardStats,
  type SellerDashboardStats as SellerDashboardStatsData,
} from "@/services/sellerDashboard";

interface SellerDashboardStatsProps {
  stats: SellerDashboardStatsData | null;
  loading: boolean;
}

function SellerStatsCarousel({ stats, loading }: SellerDashboardStatsProps) {
  const formatCount = (value: number | undefined) =>
    value === undefined ? "0" : new Intl.NumberFormat("en-GB").format(value);

  const formatRevenue = (value: number | undefined) =>
    value === undefined
      ? "0.00"
      : new Intl.NumberFormat("en-GB", {
          style: "currency",
          currency: "GBP",
          maximumFractionDigits: 2,
        }).format(value);
  const pendingReviewsUnavailable =
    stats === null || stats.pending_reviews_count === null;
  const pendingReviewsCount = stats?.pending_reviews_count ?? undefined;

  const isService = stats?.shop_type === "service";

  const cards: StatCardData[] = [
    {
      label: isService ? "Overall services" : "Overall items",
      value: formatCount(stats?.products_count),
      detail: isService ? "Services in your shop" : "Items in your shop",
      href: "/seller/items",
      icon: Package,
    },
    {
      label: isService ? "Overall bookings" : "Overall sales",
      value: formatCount(stats?.sales_count),
      detail: isService ? "Services booked and paid" : "Items sold in paid orders",
      href: "/seller/orders",
      icon: TrendingUp,
    },
    {
      label: "Overall revenue",
      value: formatRevenue(stats?.revenue_gbp),
      detail: "Recorded in GBP",
      href: "/seller/transactions",
      icon: PoundSterling,
    },
    {
      label: isService ? "Overall service orders" : "Overall orders",
      value: formatCount(stats?.orders_count),
      detail: isService ? "Orders for your services" : "Orders containing your items",
      href: "/seller/orders",
      icon: ShoppingBasket,
    },
    {
      label: isService ? "To complete" : "To fulfil",
      value: formatCount(stats?.pending_orders_count),
      detail: isService
        ? "Paid bookings not yet completed"
        : "Paid orders not yet delivered",
      href: "/seller/orders",
      icon: Clock,
    },
    {
      label: "Pending reviews",
      value:
        pendingReviewsUnavailable
          ? "—"
          : formatCount(pendingReviewsCount),
      detail:
        pendingReviewsUnavailable
          ? "Review moderation is not available yet"
          : "Reviews waiting for a response",
      href: "/seller/reviews?status=pending",
      icon: MessageSquareText,
    },
    {
      label: "Overall reviews",
      value: formatCount(stats?.reviews_count),
      detail: "Reviews received by your shop",
      href: "/seller/reviews",
      icon: Star,
    },
  ];

  return (
    <StatsCarousel title="Overall stats" description="A quick look at how your shop is doing." cards={cards} loading={loading} />
  );
}

export default function SellerDashboardStats() {
  const [stats, setStats] = useState<SellerDashboardStatsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    void fetchSellerDashboardStats(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setStats(result);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "We could not load your seller statistics.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [loadAttempt]);

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-foreground">
            Stats couldn’t load: <span className="text-muted">{error}</span>
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              setLoadAttempt((attempt) => attempt + 1);
            }}
            className="min-h-10 shrink-0 rounded-lg px-3 font-semibold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Try again
          </button>
        </div>
      )}
      <SellerStatsCarousel stats={stats} loading={loading} />
    </div>
  );
}
