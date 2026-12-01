"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Search } from "lucide-react";
import {
  fetchAdminSearchDemands,
  type AdminSearchDemand,
} from "@/services/searchDemands";

export function AdminSearchDemands() {
  const [unmatchedOnly, setUnmatchedOnly] = useState(true);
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
            Unmatched searches are flagged for admin review.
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
