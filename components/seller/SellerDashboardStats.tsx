"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Package,
  PoundSterling,
  ShoppingBasket,
  Star,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import {
  fetchSellerDashboardStats,
  type SellerDashboardStats as SellerDashboardStatsData,
} from "@/services/sellerDashboard";

interface SellerStatCardProps {
  label: string;
  value: string;
  detail: string;
  href: string;
  icon: LucideIcon;
  loading: boolean;
}

export function SellerStatCard({
  label,
  value,
  detail,
  href,
  icon: Icon,
  loading,
}: SellerStatCardProps) {
  return (
    <Link
      href={href}
      className="group relative flex min-h-44 min-w-0 flex-1 snap-start flex-col overflow-hidden rounded-2xl border border-border bg-background p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-6"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary/5 transition-transform duration-300 group-hover:scale-125"
      />
      <div className="relative flex items-start justify-between gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon size={21} strokeWidth={1.9} aria-hidden="true" />
        </span>
        <span className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
          <ChevronRight size={18} aria-hidden="true" />
        </span>
      </div>
      <p className="relative mt-5 text-sm font-medium text-muted">{label}</p>
      <div className="relative mt-1 min-h-9">
        {loading ? (
          <span
            aria-label={`Loading ${label.toLowerCase()}`}
            className="mt-1 block h-8 w-24 animate-pulse rounded-lg bg-surface"
          />
        ) : (
          <p className="wrap-break-words font-heading text-3xl font-bold tracking-tight text-foreground">
            {value}
          </p>
        )}
      </div>
      <p className="relative mt-1 text-xs leading-5 text-muted">{detail}</p>
    </Link>
  );
}

interface SellerDashboardStatsProps {
  stats: SellerDashboardStatsData | null;
  loading: boolean;
}

function SellerStatsCarousel({ stats, loading }: SellerDashboardStatsProps) {
  const carouselRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: -1 | 1) => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    carousel.scrollBy({
      left: direction * carousel.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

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

  const cards: Array<Omit<SellerStatCardProps, "loading">> = [
    {
      label: "Overall products",
      value: formatCount(stats?.products_count),
      detail: "Products in your shop",
      href: "/seller/items",
      icon: Package,
    },
    {
      label: "Overall sales",
      value: formatCount(stats?.sales_count),
      detail: "Items sold in paid orders",
      href: "/seller/orders",
      icon: TrendingUp,
    },
    {
      label: "Overall revenue",
      value: formatRevenue(stats?.revenue_gbp),
      detail: "Recorded in GBP",
      href: "/seller/payouts",
      icon: PoundSterling,
    },
    {
      label: "Overall orders",
      value: formatCount(stats?.orders_count),
      detail: "Orders containing your items",
      href: "/seller/orders",
      icon: ShoppingBasket,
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
    <section aria-labelledby="seller-overall-stats" className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2
            id="seller-overall-stats"
            className="font-heading text-xl font-bold text-foreground sm:text-2xl"
          >
            Overall stats
          </h2>
          <p className="mt-1 text-sm text-muted">
            A quick look at how your shop is doing.
          </p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <button
            type="button"
            aria-label="Scroll stats left"
            onClick={() => scroll(-1)}
            className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronLeft size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Scroll stats right"
            onClick={() => scroll(1)}
            className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronRight size={19} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={carouselRef}
        role="region"
        aria-label="Scrollable seller statistics"
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-3 sm:gap-4"
      >
        {cards.map((card) => (
          <div
            key={card.label}
            className="flex w-[82%] shrink-0 snap-start sm:w-1/2 lg:w-1/3 xl:w-1/4"
          >
            <SellerStatCard {...card} loading={loading} />
          </div>
        ))}
      </div>
    </section>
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
