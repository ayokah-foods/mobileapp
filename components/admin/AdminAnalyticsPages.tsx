"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { StatCard } from "@/components/admin/AdminPeopleParts";
import {
  AnalyticsBreakdown,
  AnalyticsPrivacyNote,
  AnalyticsTrendChart,
} from "@/components/admin/AdminAnalyticsParts";
import {
  fetchAdminVisitorAnalytics,
  fetchAdminWishlistAnalytics,
  type AnalyticsDays,
} from "@/services/adminAnalytics";

function AnalyticsHeader({
  title,
  description,
  days,
  onDaysChange,
  isFetching,
  onRefresh,
}: {
  title: string;
  description: string;
  days: AnalyticsDays;
  onDaysChange: (days: AnalyticsDays) => void;
  isFetching: boolean;
  onRefresh: () => void;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
          Analytics & privacy
        </p>
        <h2 className="mt-2 font-heading text-2xl font-bold">{title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">{description}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <label className="sr-only" htmlFor="analytics-days">
          Reporting period
        </label>
        <select
          id="analytics-days"
          value={days}
          onChange={(event) =>
            onDaysChange(Number(event.target.value) as AnalyticsDays)
          }
          className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label={`Refresh ${title.toLowerCase()}`}
          className="inline-flex size-10 items-center justify-center rounded-xl border border-border text-foreground transition-colors hover:bg-surface disabled:opacity-50"
        >
          <RefreshCw
            className={`size-4 ${isFetching ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>
    </header>
  );
}

function ReportState({
  isPending,
  error,
  onRetry,
  children,
}: {
  isPending: boolean;
  error: Error | null;
  onRetry: () => void;
  children: ReactNode;
}) {
  if (isPending) {
    return (
      <p className="rounded-xl bg-surface p-4 text-sm text-muted" role="status">
        Loading analytics…
      </p>
    );
  }
  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
      >
        <p>This analytics report could not be loaded.</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 font-semibold underline underline-offset-2"
        >
          Try again
        </button>
      </div>
    );
  }
  return children;
}

export function AdminVisitorAnalyticsPage() {
  const [days, setDays] = useState<AnalyticsDays>(30);
  const query = useQuery({
    queryKey: ["admin-analytics", "visitors", days],
    queryFn: async () => {
      try {
        return await fetchAdminVisitorAnalytics(days);
      } catch (error) {
        console.error("Could not load visitor analytics.", error);
        throw error;
      }
    },
  });

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <AnalyticsHeader
        title="Visitor analytics"
        description="Understand consented visitor activity and broad device and country patterns."
        days={days}
        onDaysChange={setDays}
        isFetching={query.isFetching}
        onRefresh={() => void query.refetch()}
      />
      <AnalyticsPrivacyNote>
        Only aggregate counts from visitors who granted analytics consent are
        shown. Visitor IDs, page paths, contact details, addresses, and cart
        contents are not available in this report. Small device and country
        groups are combined for privacy. Use this information for broad service
        improvements, not to identify or contact a visitor.
      </AnalyticsPrivacyNote>
      <ReportState
        isPending={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        {query.data ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <StatCard
                label={`New consented visitors · ${days} days`}
                value={query.data.new_visitors}
              />
              <StatCard
                label={`Active consented visitors · ${days} days`}
                value={query.data.active_visitors}
              />
            </div>
            <AnalyticsTrendChart
              title="New analytics consents by day"
              points={query.data.daily_consents}
            />
            <div className="grid gap-5 lg:grid-cols-2">
              <AnalyticsBreakdown
                title="Device types"
                rows={query.data.devices}
              />
              <AnalyticsBreakdown
                title="Countries"
                rows={query.data.countries}
              />
            </div>
            <p className="text-xs text-muted">
              New visitors are counted by consent date. Active visitors were
              last seen during the selected period. Analytics records are
              automatically deleted after 365 days.
            </p>
          </>
        ) : null}
      </ReportState>
    </div>
  );
}

export function AdminWishlistTrendsPage() {
  const [days, setDays] = useState<AnalyticsDays>(30);
  const query = useQuery({
    queryKey: ["admin-analytics", "wishlists", days],
    queryFn: async () => {
      try {
        return await fetchAdminWishlistAnalytics(days);
      } catch (error) {
        console.error("Could not load wishlist trends.", error);
        throw error;
      }
    },
  });

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <AnalyticsHeader
        title="Wishlist trends"
        description="Use saved-item patterns to inform merchandising and improve catalog coverage."
        days={days}
        onDaysChange={setDays}
        isFetching={query.isFetching}
        onRefresh={() => void query.refetch()}
      />
      <AnalyticsPrivacyNote>
        This is a read-only aggregate report. It never shows who saved an item,
        customer addresses, or cart contents. Wishlist saves indicate interest,
        not a purchase commitment. Addition history only includes saved items
        that still exist in customer wishlists; removed items are not retained
        for historical reporting.
      </AnalyticsPrivacyNote>
      <ReportState
        isPending={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        {query.data ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <StatCard
                label="Current saved items"
                value={query.data.current_saved_items}
              />
              <StatCard
                label="Customers with saved items"
                value={query.data.current_wishlist_owners}
              />
              <StatCard
                label={`Retained additions · ${days} days`}
                value={query.data.retained_additions_in_period}
              />
            </div>
            <AnalyticsTrendChart
              title="Retained wishlist additions by day"
              points={query.data.daily_additions}
            />
            <section className="overflow-hidden rounded-2xl border border-border bg-background">
              <div className="border-b border-border p-5">
                <h3 className="font-heading text-lg font-bold">
                  Most-saved listings
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Current saved-item counts; customer identities are never
                  shown.
                </p>
              </div>
              {query.data.top_listings.length ? (
                <ol className="divide-y divide-border">
                  {query.data.top_listings.map((listing) => (
                    <li
                      key={listing.listing_id}
                      className="flex items-start justify-between gap-4 p-4"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold">
                          {listing.title}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {listing.shop_name}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                        {listing.wishlist_count}{" "}
                        {listing.wishlist_count === 1 ? "save" : "saves"}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="p-5 text-sm text-muted">
                  No saved listings are available yet.
                </p>
              )}
            </section>
          </>
        ) : null}
      </ReportState>
    </div>
  );
}
