"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Search } from "lucide-react";
import { StatCard } from "@/components/admin/AdminPeopleParts";
import {
  AnalyticsPrivacyNote,
  AnalyticsTrendChart,
} from "@/components/admin/AdminAnalyticsParts";
import {
  fetchAdminSearchDemandAnalytics,
  type AnalyticsDays,
} from "@/services/adminAnalytics";
import {
  fetchAdminSearchDemands,
  type AdminSearchDemand,
} from "@/services/searchDemands";

export function AdminSearchDemands() {
  const [unmatchedOnly, setUnmatchedOnly] = useState(true);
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
  const {
    data,
    error,
    isFetching: pending,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["admin-search-demands", unmatchedOnly],
    queryFn: async () => {
      try {
        return await fetchAdminSearchDemands(unmatchedOnly);
      } catch (loadError) {
        console.error(
          "Could not load search demands for administration.",
          loadError,
        );
        throw loadError;
      }
    },
  });
  const demands: AdminSearchDemand[] = data?.items ?? [];
  const total = data?.total ?? 0;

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
            Buyer search requests
          </h2>
          <p className="mt-1 text-sm text-muted">
            Review recurring unmet searches and use trends to guide catalog
            planning.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex rounded-xl border border-border p-1"
            role="group"
            aria-label="Search request filter"
          >
            <button
              type="button"
              aria-pressed={unmatchedOnly}
              onClick={() => setUnmatchedOnly(true)}
              className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors ${
                unmatchedOnly
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:bg-surface"
              }`}
            >
              Unmatched
            </button>
            <button
              type="button"
              aria-pressed={!unmatchedOnly}
              onClick={() => setUnmatchedOnly(false)}
              className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors ${
                !unmatchedOnly
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:bg-surface"
              }`}
            >
              All
            </button>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={pending}
            aria-label="Refresh search requests"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-foreground transition-colors hover:bg-surface disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={pending ? "animate-spin" : ""}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <AnalyticsPrivacyNote>
        Search requests are read-only analytics signals, not instructions to
        automatically create listings. Review repeated unmatched terms and
        verify demand with sellers before making catalog changes. Search text
        is user-entered and may include sensitive information; keep this view
        limited to authorized staff and never use searches to identify or
        contact customers.
      </AnalyticsPrivacyNote>

      <div className="mt-5 flex justify-end">
        <label className="flex items-center gap-2 text-sm text-muted">
          Trend period
          <select
            value={days}
            onChange={(event) =>
              setDays(Number(event.target.value) as AnalyticsDays)
            }
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-foreground"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
          </select>
        </label>
      </div>

      {analytics.error ? (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
        >
          <p>Search demand trends could not be loaded.</p>
          <button
            type="button"
            onClick={() => void analytics.refetch()}
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : analytics.isPending ? (
        <p className="mt-3 rounded-xl bg-surface p-4 text-sm text-muted" role="status">
          Loading search trends…
        </p>
      ) : analytics.data ? (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label={`Searches · ${days} days`}
              value={analytics.data.total_searches}
            />
            <StatCard
              label="Unmatched searches"
              value={analytics.data.unmatched_searches}
            />
            <StatCard
              label="Distinct search terms"
              value={analytics.data.unique_terms}
            />
          </div>
          <AnalyticsTrendChart
            title="Search requests by day"
            points={analytics.data.daily_searches}
          />
          <section className="rounded-2xl border border-border bg-background p-5">
            <h3 className="font-heading text-lg font-bold">
              Most-requested terms
            </h3>
            {analytics.data.top_terms.length ? (
              <ul className="mt-3 divide-y divide-border">
                {analytics.data.top_terms.map((term) => (
                  <li
                    key={term.term}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <span className="break-words font-medium">{term.term}</span>
                    <span className="shrink-0 text-right text-muted">
                      {term.searches} searches
                      {term.unmatched_searches > 0
                        ? ` · ${term.unmatched_searches} unmatched`
                        : ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">
                No searches were recorded during this period.
              </p>
            )}
          </section>
        </div>
      ) : null}

      <p className="mt-5 text-xs font-medium text-muted" aria-live="polite">
        {total} {total === 1 ? "request" : "requests"}
        {unmatchedOnly ? " need review" : " recorded"}
      </p>

      {error ? (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
        >
          <p>Search requests could not be loaded. Please try again.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : isPending || pending ? (
        <p className="mt-3 rounded-xl bg-surface p-4 text-sm text-muted">
          Loading search requests…
        </p>
      ) : demands.length === 0 ? (
        <p className="mt-3 rounded-xl bg-surface p-4 text-sm text-muted">
          {unmatchedOnly
            ? "There are no unmatched searches to review."
            : "No search requests have been recorded yet."}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
          {demands.map((demand) => (
            <li
              key={demand.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="break-words font-semibold text-foreground">
                  {demand.query}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {new Intl.DateTimeFormat(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(demand.created_at))}
                </p>
              </div>
              <span
                className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                  demand.seller_shop_id === null
                    ? "bg-tertiary/15 text-tertiary"
                    : "bg-surface text-foreground"
                }`}
              >
                {demand.seller_shop_id === null
                  ? "Needs review"
                  : demand.seller_shop_name ??
                    `Seller shop #${demand.seller_shop_id}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
