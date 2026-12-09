"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Check, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  fetchAdminGoogleMerchantSummary,
  syncAdminGoogleMerchant,
  type GoogleMerchantSummary,
} from "@/services/googleMerchant";

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return "Could not complete the Google Merchant request. Please try again.";
}

function dateText(value: string | null) {
  if (!value) return "Not synced yet";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function AdminGoogleMerchantPage() {
  const [summary, setSummary] = useState<GoogleMerchantSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchAdminGoogleMerchantSummary()
      .then((result) => {
        if (active) {
          setSummary(result);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) setLoadError(errorText(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function sendSelectedProducts() {
    setSyncing(true);
    setFeedback(null);
    try {
      const result = await syncAdminGoogleMerchant();
      const message =
        result.error_count > 0
          ? `${result.error_count} products failed to sync. See the error details below and ask the seller to review their Google product settings.`
          : result.item_count === 0
            ? "No selected product changes needed to be sent."
            : `${result.item_count} product inputs were sent to Google Merchant Center. Google may take several minutes to process them.`;
      setFeedback(message);
      setSummary(await fetchAdminGoogleMerchantSummary());
    } catch (error) {
      setFeedback(errorText(error));
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">Sales channels</p>
        <h1 className="font-heading text-3xl font-bold">Google Shopping</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted">
          Send only physical products selected by sellers to Ayokah’s Google
          Merchant Center.
        </p>
      </header>

      {loading ? (
        <p role="status" className="text-sm text-muted">
          Checking Google Merchant configuration…
        </p>
      ) : loadError ? (
        <div className="rounded-2xl border border-border p-5" role="alert">
          <p className="text-sm">{loadError}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setReloadKey((key) => key + 1);
            }}
          >
            Try again
          </Button>
        </div>
      ) : summary ? (
        <>
          <section
            className={`rounded-2xl border p-5 ${
              summary.configured
                ? "border-primary/30 bg-primary/5"
                : "border-tertiary/30 bg-tertiary/5"
            }`}
            aria-live="polite"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 text-primary">
                {summary.configured ? (
                  <Check size={20} aria-hidden="true" />
                ) : (
                  <TriangleAlert size={20} aria-hidden="true" />
                )}
              </span>
              <div>
                <h2 className="font-semibold">
                  {summary.configured
                    ? "Google Merchant is configured"
                    : "Google Merchant setup is incomplete"}
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  {summary.configured
                    ? "Seller-selected products are sent from Ayokah’s backend. API acceptance is not the same as Google approval; review item diagnostics in Merchant Center."
                    : "Configure the account and data source IDs, then provide service-account credentials as a secret environment variable or mounted file. The service account must have access to Ayokah’s Merchant Center."}
                </p>
                {!summary.configured && summary.configuration_issues.length > 0 && (
                  <ul className="mt-2 list-inside list-disc text-sm text-muted">
                    {summary.configuration_issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          <section
            className="grid gap-4 sm:grid-cols-3"
            aria-label="Google Merchant catalog status"
          >
            <article className="admin-metric-card">
              <p className="text-sm text-muted">Products selected by sellers</p>
              <p className="admin-metric-card__value">{summary.enabled_items}</p>
            </article>
            <article className="admin-metric-card">
              <p className="text-sm text-muted">Products needing attention</p>
              <p className="admin-metric-card__value">
                {summary.items_with_errors}
              </p>
            </article>
            <article className="admin-metric-card">
              <p className="text-sm text-muted">Last sync attempt</p>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {dateText(summary.last_sync_at)}
              </p>
            </article>
          </section>

          {summary.error_items.length > 0 && (
            <section
              className="space-y-3 rounded-2xl border border-tertiary/30 bg-tertiary/5 p-5"
              aria-labelledby="google-merchant-errors-heading"
            >
              <div>
                <h2
                  id="google-merchant-errors-heading"
                  className="font-heading text-lg font-bold"
                >
                  Products that need attention
                </h2>
                <p className="mt-1 text-sm text-muted">
                  These are the latest errors returned while building or
                  sending product data. Sellers can review the same reason in
                  their Google product settings.
                </p>
              </div>
              <ul className="space-y-3">
                {summary.error_items.map((item) => (
                  <li
                    key={item.listing_id}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <p className="font-semibold">
                      {item.title} <span className="text-muted">#{item.listing_id}</span>
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Seller: {item.seller_name ?? "Unknown"}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-tertiary">
                      {item.error}
                    </p>
                  </li>
                ))}
              </ul>
              {summary.error_items_truncated && (
                <p className="text-sm text-muted">
                  Showing the 100 most recent errors of{" "}
                  {summary.items_with_errors}.
                </p>
              )}
            </section>
          )}

          <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-xl font-bold">
                Send selected products
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Updates existing products, adds newly selected products, and
                removes products that sellers deselected or that are no longer
                active. Product processing and policy checks happen in Google
                Merchant Center.
              </p>
            </div>
            <Button
              type="button"
              loading={syncing}
              disabled={syncing || !summary.configured}
              onClick={() => void sendSelectedProducts()}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              {syncing ? "Sending products…" : "Send selected products"}
            </Button>
            {feedback && (
              <p
                role="alert"
                className="rounded-xl border border-border bg-surface p-4 text-sm"
              >
                {feedback}
              </p>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
