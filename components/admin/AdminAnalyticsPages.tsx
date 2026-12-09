"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { StatCard } from "@/components/admin/AdminPeopleParts";
import { Button } from "@/components/common/Button";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import {
  AnalyticsBreakdown,
  AnalyticsReportHeader,
  AnalyticsReportSection,
  AnalyticsTrendChart,
} from "@/components/admin/AdminAnalyticsParts";
import {
  fetchAdminCartAnalytics,
  fetchAdminVisitorAnalytics,
  fetchAdminWishlistAnalytics,
  type AnalyticsDays,
} from "@/services/adminAnalytics";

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
        <Button
          type="button"
          onClick={onRetry}
          variant="ghost"
          className="mt-2 min-h-10 px-3 text-sm font-semibold underline underline-offset-2"
        >
          Try again
        </Button>
      </div>
    );
  }
  return children;
}

function formatTrackedDuration(durationMs: number) {
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export function AdminVisitorAnalyticsPage() {
  const [days, setDays] = useState<AnalyticsDays>(30);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const query = useQuery({
    queryKey: ["admin-analytics", "visitors", days, pageSize, page],
    queryFn: async () => {
      try {
        return await fetchAdminVisitorAnalytics(
          days,
          pageSize,
          (page - 1) * pageSize,
        );
      } catch (error) {
        console.error("Could not load visitor analytics.", error);
        throw error;
      }
    },
  });
  const totalPages = Math.max(
    1,
    Math.ceil((query.data?.top_pages_total ?? 0) / pageSize),
  );
  const pageStart =
    query.data?.top_pages_total && query.data.top_pages_total > 0
      ? (page - 1) * pageSize + 1
      : 0;
  const pageEnd = Math.min(
    page * pageSize,
    query.data?.top_pages_total ?? 0,
  );

  return (
    <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6">
      <AnalyticsReportSection>
        <AnalyticsReportHeader
          eyebrow="Analytics & privacy"
          title="Visitor analytics"
          description="Understand consented visitor activity and broad device and country patterns."
          days={days}
          onDaysChange={(nextDays) => {
            setDays(nextDays);
            setPage(1);
          }}
          isFetching={query.isFetching}
          onRefresh={() => void query.refetch()}
        />
        <div className="mt-4">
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
                <section className="rounded-2xl border border-border bg-background p-5">
                  <h3 className="font-heading text-lg font-bold">
                    Most-viewed pages
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    Visit totals include visitor/page records first recorded
                    during the selected period; older records keep cumulative
                    counts that cannot be split by date.
                  </p>
                  {query.data.top_pages_total === 0 ? (
                    <p className="mt-4 rounded-xl bg-surface p-4 text-sm text-muted">
                      No page-view records were first recorded during this
                      period.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-border">
                      {query.data.top_pages.map((pageEntry) => (
                        <li
                          key={pageEntry.path}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="break-words font-semibold">
                              {pageEntry.page_title || pageEntry.path}
                            </p>
                            <p className="mt-1 break-all font-mono text-xs text-muted">
                              {pageEntry.path}
                            </p>
                          </div>
                          <div className="grid shrink-0 grid-cols-3 gap-4 text-sm sm:text-right">
                            <div>
                              <p className="font-semibold">
                                {pageEntry.visits}
                              </p>
                              <p className="text-xs text-muted">visits</p>
                            </div>
                            <div>
                              <p className="font-semibold">
                                {pageEntry.consented_visitors}
                              </p>
                              <p className="text-xs text-muted">visitors</p>
                            </div>
                            <div>
                              <p className="font-semibold">
                                {formatTrackedDuration(
                                  pageEntry.total_duration_ms,
                                )}
                              </p>
                              <p className="text-xs text-muted">tracked time</p>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  {query.data.top_pages_total > 0 ? (
                    <nav
                      aria-label="Visitor page analytics pagination"
                      className="mt-4 flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <SelectDropdown
                          aria-label="Page results per page"
                          value={String(pageSize)}
                          options={[
                            { label: "10 per page", value: "10" },
                            { label: "20 per page", value: "20" },
                            { label: "50 per page", value: "50" },
                          ]}
                          onChange={(event) => {
                            setPageSize(Number(event.target.value));
                            setPage(1);
                          }}
                          containerClassName="w-36"
                          className="min-h-12 text-sm"
                        />
                        <span className="text-sm text-muted">
                          Showing {pageStart}–{pageEnd} of{" "}
                          {query.data.top_pages_total} page paths
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="text-sm text-muted">
                          Page {page} of {totalPages}
                        </span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            aria-label="Previous page"
                            disabled={page <= 1 || query.isFetching}
                            onClick={() => setPage((current) => current - 1)}
                            className="size-12 min-h-12 p-0"
                          >
                            <ChevronLeft size={18} aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            aria-label="Next page"
                            disabled={page >= totalPages || query.isFetching}
                            onClick={() => setPage((current) => current + 1)}
                            className="size-12 min-h-12 p-0"
                          >
                            <ChevronRight size={18} aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </nav>
                  ) : null}
                </section>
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
      </AnalyticsReportSection>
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
    <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6">
      <AnalyticsReportSection>
        <AnalyticsReportHeader
          eyebrow="Analytics & privacy"
          title="Wishlist trends"
          description="Use saved-item patterns to inform merchandising and improve catalog coverage."
          days={days}
          onDaysChange={setDays}
          isFetching={query.isFetching}
          onRefresh={() => void query.refetch()}
        />
        <div className="mt-4 space-y-6">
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
      </AnalyticsReportSection>
    </div>
  );
}

export function AdminCartTrendsPage() {
  const [days, setDays] = useState<AnalyticsDays>(30);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const query = useQuery({
    queryKey: ["admin-analytics", "carts", days, pageSize, page],
    queryFn: async () => {
      try {
        return await fetchAdminCartAnalytics(
          days,
          pageSize,
          (page - 1) * pageSize,
        );
      } catch (error) {
        console.error("Could not load cart trends.", error);
        throw error;
      }
    },
  });
  const totalPages = Math.max(
    1,
    Math.ceil((query.data?.top_listings_total ?? 0) / pageSize),
  );
  const pageStart =
    query.data?.top_listings_total && query.data.top_listings_total > 0
      ? (page - 1) * pageSize + 1
      : 0;
  const pageEnd = Math.min(
    page * pageSize,
    query.data?.top_listings_total ?? 0,
  );

  return (
    <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6">
      <AnalyticsReportSection>
        <AnalyticsReportHeader
          eyebrow="Analytics & privacy"
          title="Cart trends"
          description="Review recently active carts and the listings shoppers are adding."
          days={days}
          onDaysChange={(nextDays) => {
            setDays(nextDays);
            setPage(1);
          }}
          isFetching={query.isFetching}
          onRefresh={() => void query.refetch()}
        />
        <div className="mt-4 space-y-6">
          <ReportState
            isPending={query.isPending}
            error={query.error}
            onRetry={() => void query.refetch()}
          >
            {query.data ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label={`New carts · ${days} days`}
                    value={query.data.new_carts}
                  />
                  <StatCard
                    label={`Active carts · ${days} days`}
                    value={query.data.active_carts}
                  />
                  <StatCard
                    label={`Cart item records updated · ${days} days`}
                    value={query.data.cart_items_updated}
                  />
                  <StatCard
                    label="Units in recently updated items"
                    value={query.data.units_in_recently_updated_items}
                  />
                </div>
                <section className="space-y-4 rounded-2xl border border-border bg-background p-5">
                  <div>
                    <h3 className="font-heading text-lg font-bold">
                      Checkout funnel · {days} days
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      Cart activity counts carts with updated items; funnel
                      stages count unique tracked checkout journeys. Payment
                      attempts and outcomes come from Stripe events. No card
                      details are stored in this report.
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      label="Cart activity"
                      value={query.data.checkout_funnel.cart_activity}
                    />
                    <StatCard
                      label="Checkout opened"
                      value={query.data.checkout_funnel.checkout_opened}
                    />
                    <StatCard
                      label="Checkout initialized"
                      value={query.data.checkout_funnel.checkout_initialized}
                    />
                    <StatCard
                      label="Payment intent created"
                      value={query.data.checkout_funnel.payment_intent_created}
                    />
                    <StatCard
                      label="Payment attempted"
                      value={query.data.checkout_funnel.payment_attempted}
                    />
                    <StatCard
                      label="Payment succeeded"
                      value={query.data.checkout_funnel.payment_succeeded}
                    />
                    <StatCard
                      label="Payment failed"
                      value={query.data.checkout_funnel.payment_failed}
                    />
                    <StatCard
                      label="Payment intent setup failed"
                      value={
                        query.data.checkout_funnel
                          .payment_intent_creation_failed
                      }
                    />
                  </div>
                  <div className="rounded-xl bg-surface p-4">
                    <h4 className="text-sm font-semibold">
                      Payment failure reason codes
                    </h4>
                    {query.data.checkout_funnel.failure_reasons.length ? (
                      <ul className="mt-2 space-y-2">
                        {query.data.checkout_funnel.failure_reasons.map(
                          (reason) => (
                            <li
                              key={`${reason.stage}:${reason.reason_code}`}
                              className="flex items-center justify-between gap-4 text-sm"
                            >
                              <span className="min-w-0">
                                <span className="mr-2 text-xs text-muted">
                                  {reason.stage === "payment_failed"
                                    ? "Payment"
                                    : "Setup"}
                                </span>
                                <code className="break-all text-muted">
                                  {reason.reason_code}
                                </code>
                              </span>
                              <span className="font-semibold">{reason.count}</span>
                            </li>
                          ),
                        )}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-muted">
                        No payment failure reason codes recorded in this period.
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    Funnel tracking starts with this release; earlier carts and
                    payment activity cannot be reconstructed.
                  </p>
                </section>
                <AnalyticsTrendChart
                  title="New carts by day"
                  points={query.data.daily_cart_creations}
                />
                <section className="overflow-hidden rounded-2xl border border-border bg-background">
                  <div className="border-b border-border p-5">
                    <h3 className="font-heading text-lg font-bold">
                      Listings in recently active carts
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      Quantities reflect current values for cart items updated
                      during the selected period. Cart and shopper identifiers
                      and selected options are not shown.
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
                          <div className="grid shrink-0 grid-cols-2 gap-4 text-right text-sm">
                            <div>
                              <p className="font-semibold">
                                {listing.carts_with_listing}
                              </p>
                              <p className="text-xs text-muted">
                                {listing.carts_with_listing === 1
                                  ? "cart"
                                  : "carts"}
                              </p>
                            </div>
                            <div>
                              <p className="font-semibold">
                                {listing.units_in_carts}
                              </p>
                              <p className="text-xs text-muted">
                                {listing.units_in_carts === 1
                                  ? "unit"
                                  : "units"}
                              </p>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="p-5 text-sm text-muted">
                      No recently updated cart items were recorded during this
                      period.
                    </p>
                  )}
                  {query.data.top_listings_total > 0 ? (
                    <nav
                      aria-label="Cart listing analytics pagination"
                      className="flex flex-col gap-4 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        
                        <span className="text-sm text-muted">
                          Showing {pageStart}–{pageEnd} of{" "}
                          {query.data.top_listings_total} listings
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="text-sm text-muted">
                          Page {page} of {totalPages}
                        </span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            aria-label="Previous page"
                            disabled={page <= 1 || query.isFetching}
                            onClick={() => setPage((current) => current - 1)}
                            className="size-12 min-h-12 p-0"
                          >
                            <ChevronLeft size={18} aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            aria-label="Next page"
                            disabled={page >= totalPages || query.isFetching}
                            onClick={() => setPage((current) => current + 1)}
                            className="size-12 min-h-12 p-0"
                          >
                            <ChevronRight size={18} aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </nav>
                  ) : null}
                </section>
                <p className="text-xs text-muted">
                  Active carts include carts created during this period or
                  containing an item updated during it. Cart status is not
                  stored, so this report does not classify abandoned carts.
                </p>
              </>
            ) : null}
          </ReportState>
        </div>
      </AnalyticsReportSection>
    </div>
  );
}
