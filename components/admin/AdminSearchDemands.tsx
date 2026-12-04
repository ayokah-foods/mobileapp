"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Mail, RefreshCw, Search } from "lucide-react";
import { StatCard } from "@/components/admin/AdminPeopleParts";
import {
  AnalyticsPrivacyNote,
  AnalyticsTrendChart,
} from "@/components/admin/AdminAnalyticsParts";
import { Button } from "@/components/common/Button";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import {
  fetchAdminSearchDemandAnalytics,
  notifyAdminSearchDemandSeller,
  type AdminSearchDemandSeller,
  type AnalyticsDays,
} from "@/services/adminAnalytics";

function SearchDemandSellerCard({
  term,
  seller,
  days,
}: {
  term: string;
  seller: AdminSearchDemandSeller;
  days: AnalyticsDays;
}) {
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);
  const activeListings = seller.listings.filter((listing) => listing.is_active);
  const canNotify =
    seller.searches >= 5 && seller.listing_clicks > 0 && activeListings.length > 0;

  const notifySeller = async () => {
    setSending(true);
    setNotice(null);
    try {
      const result = await notifyAdminSearchDemandSeller(
        term,
        seller.seller_shop_id,
        days,
      );
      setNotice({
        message: `Demand summary sent to ${result.seller_shop_name}.`,
        isError: false,
      });
    } catch (error) {
      console.error("Could not send search demand to seller.", error);
      setNotice({
        message:
          "Could not send this notice. Check the demand threshold and email service, then retry.",
        isError: true,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-background p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h4 className="font-semibold text-foreground">
            {seller.seller_shop_name}
          </h4>
          <p className="mt-1 text-xs text-muted">
            {seller.searches} searches · {seller.listing_clicks} listing clicks
          </p>
        </div>
        {canNotify ? (
          <Button
            type="button"
            onClick={() => void notifySeller()}
            loading={sending}
            variant="outline"
            className="min-h-10 px-3 text-sm"
          >
            <Mail size={16} aria-hidden="true" />
            {sending ? "Sending…" : "Email seller"}
          </Button>
        ) : (
          <p className="text-xs text-muted">
            Seller notice requires 5 searches and an active clicked listing.
          </p>
        )}
      </div>

      {seller.listings.length ? (
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
          {seller.listings.map((listing) => (
            <li
              key={listing.listing_id}
              className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                {listing.is_active ? (
                  <a
                    href={`/item/${encodeURIComponent(listing.slug)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-foreground underline decoration-border underline-offset-4 hover:text-primary"
                  >
                    <span className="break-words">{listing.title}</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ) : (
                  <p className="break-words font-medium text-muted">
                    {listing.title} <span>(inactive)</span>
                  </p>
                )}
              </div>
              <span className="shrink-0 text-xs text-muted">
                {listing.clicks} {listing.clicks === 1 ? "click" : "clicks"}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-xl bg-surface p-3 text-sm text-muted">
          Older demand records did not retain item-level click details.
        </p>
      )}

      {notice && (
        <p
          role={notice.isError ? "alert" : "status"}
          className={`mt-3 text-sm ${
            notice.isError ? "text-danger" : "text-primary"
          }`}
        >
          {notice.message}
        </p>
      )}
    </article>
  );
}

export function AdminSearchDemands() {
  const [days, setDays] = useState<AnalyticsDays>(30);
  const analytics = useQuery({
    queryKey: ["admin-analytics", "search-demand", days],
    queryFn: async () => {
      try {
        return await fetchAdminSearchDemandAnalytics(days);
      } catch (loadError) {
        console.error(
          "Could not load search demand analytics for administration.",
          loadError,
        );
        throw loadError;
      }
    },
  });

  return (
    <section className="mt-8 rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-primary">
            <Search size={18} aria-hidden="true" />
            <p className="text-xs font-bold uppercase tracking-[0.14em]">
              Search demand
            </p>
          </div>
          <h2 className="mt-2 font-heading text-xl font-bold text-foreground">
            What buyers are looking for
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            See repeated search terms, which listings buyers opened, and where
            catalog coverage may be missing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <SelectDropdown
            label=""
            aria-label="Trend period"
            value={String(days)}
            options={[
              { label: "7 days", value: "7" },
              { label: "30 days", value: "30" },
              { label: "90 days", value: "90" },
            ]}
            onChange={(event) =>
              setDays(Number(event.target.value) as AnalyticsDays)
            }
            containerClassName="w-full sm:w-36"
            className="min-h-10 text-sm"
          />
          <Button
            type="button"
            onClick={() => void analytics.refetch()}
            disabled={analytics.isFetching}
            aria-label="Refresh search demand"
            variant="outline"
            className="h-10 min-h-10 w-10 p-0"
          >
            <RefreshCw
              size={17}
              className={analytics.isFetching ? "animate-spin" : ""}
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>

      <AnalyticsPrivacyNote>
        Search text can contain sensitive information. Visitor totals include
        only consented analytics and are hidden below five people. Seller
        notices require repeated demand and include aggregated counts and
        clicked listings only—never visitor identities.
      </AnalyticsPrivacyNote>

      {analytics.error ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
        >
          <p>Search demand could not be loaded.</p>
          <Button
            type="button"
            onClick={() => void analytics.refetch()}
            variant="ghost"
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Try again
          </Button>
        </div>
      ) : analytics.isPending ? (
        <p className="mt-4 rounded-xl bg-surface p-4 text-sm text-muted" role="status">
          Loading search demand…
        </p>
      ) : analytics.data ? (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={`Searches · ${days} days`}
              value={analytics.data.total_searches}
            />
            <StatCard
              label="Listing clicks"
              value={analytics.data.listing_clicks}
            />
            <StatCard
              label="Unmatched searches"
              value={analytics.data.unmatched_searches}
            />
            <StatCard
              label="Consented visitors"
              value={
                analytics.data.consented_visitors === null
                  ? "Fewer than 5"
                  : analytics.data.consented_visitors
              }
            />
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-surface/40 p-4 text-sm text-muted">
            <strong className="text-foreground">How to read this:</strong>{" "}
            searches count submitted queries; listing clicks count searches
            that opened an item. Visitor totals are anonymous aggregates, and
            small groups are suppressed.
          </div>

          <div className="mt-5">
            <AnalyticsTrendChart
              title="Searches by day"
              points={analytics.data.daily_searches}
            />
          </div>

          <section className="mt-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-heading text-lg font-bold text-foreground">
                  Most-requested search terms
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Open a term to see clicked items and optionally notify their
                  sellers.
                </p>
              </div>
              <p className="text-xs text-muted">
                {analytics.data.unique_terms} distinct terms
              </p>
            </div>

            {analytics.data.top_terms.length ? (
              <div className="mt-3 space-y-3">
                {analytics.data.top_terms.map((term) => {
                  const clickRate = term.searches
                    ? Math.round((term.listing_clicks / term.searches) * 100)
                    : 0;
                  const matchStatus =
                    term.unmatched_searches === term.searches
                      ? "No listing opened"
                      : term.unmatched_searches > 0
                        ? "Some searches unmatched"
                        : "Matched";

                  return (
                    <details
                      key={term.term}
                      className="group rounded-2xl border border-border bg-background"
                    >
                      <summary className="flex cursor-pointer list-none flex-col gap-3 p-4 marker:hidden sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="break-words font-semibold text-foreground">
                              {term.term}
                            </span>
                            <span className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
                              {matchStatus}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-muted">
                            {term.searches} searches · {term.listing_clicks}{" "}
                            listing clicks · {clickRate}% click-through ·{" "}
                            {term.consented_visitors === null
                              ? "fewer than 5 consented visitors"
                              : `${term.consented_visitors} consented visitors`}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-primary">
                          View items and sellers
                        </span>
                      </summary>

                      <div className="border-t border-border p-4">
                        {term.sellers.length ? (
                          <div className="space-y-3">
                            {term.sellers.map((seller) => (
                              <SearchDemandSellerCard
                                key={seller.seller_shop_id}
                                term={term.term}
                                seller={seller}
                                days={days}
                              />
                            ))}
                          </div>
                        ) : (
                          <p className="rounded-xl bg-surface p-4 text-sm text-muted">
                            No listing was opened for this term, so there is no
                            seller to notify. Review the search when planning
                            catalog coverage.
                          </p>
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 rounded-xl bg-surface p-4 text-sm text-muted">
                No searches were recorded during this period.
              </p>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}
