"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Check, Copy, RefreshCw, Share2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import {
  fetchAdminMetaCatalogSummary,
  fetchAdminMicrosoftCatalogSummary,
  fetchAdminPinterestCatalogSummary,
  syncAdminMetaCatalog,
  syncAdminMicrosoftCatalog,
  syncAdminPinterestCatalog,
  type MetaCatalogSummary,
  type MicrosoftCatalogSummary,
  type PinterestCatalogSummary,
} from "@/services/metaCatalog";

function errorText(error: unknown) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : "Meta catalog request failed.";
}

export default function AdminMetaCatalogPage() {
  const [summary, setSummary] = useState<MetaCatalogSummary | null>(null);
  const [microsoft, setMicrosoft] =
    useState<MicrosoftCatalogSummary | null>(null);
  const [pinterest, setPinterest] =
    useState<PinterestCatalogSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminMetaCatalogSummary(),
      fetchAdminMicrosoftCatalogSummary(),
      fetchAdminPinterestCatalogSummary(),
    ])
      .then(([metaSummary, microsoftSummary, pinterestSummary]) => {
        if (active) {
          setSummary(metaSummary);
          setMicrosoft(microsoftSummary);
          setPinterest(pinterestSummary);
        }
      })
      .catch((error: unknown) => {
        if (active) toast.error(errorText(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function sync() {
    setSyncing(true);
    try {
      const result = await syncAdminMetaCatalog();
      if (result.error_count > 0) {
        toast.error(
          `${result.item_count} catalog entries submitted; Meta reported validation errors for ${result.error_count}. Review the seller product details.`,
        );
      } else {
        toast.success(
          `${result.item_count} catalog entries submitted to Meta.`,
        );
      }
      setSummary(await fetchAdminMetaCatalogSummary());
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSyncing(false);
    }
  }

  async function copyFeedUrl() {
    if (!summary?.feed_url) return;
    await navigator.clipboard.writeText(
      `${summary.feed_url}?token=YOUR_META_CATALOG_FEED_TOKEN`,
    );
    toast.success("Feed URL copied. Add the real feed token from backend env.");
  }

  async function syncMicrosoft() {
    setSyncing(true);
    try {
      const result = await syncAdminMicrosoftCatalog();
      toast.success(
        `${result.item_count} products submitted to Microsoft Shopping.`,
      );
      setMicrosoft(await fetchAdminMicrosoftCatalogSummary());
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSyncing(false);
    }
  }

  async function syncPinterest() {
    setSyncing(true);
    try {
      const result = await syncAdminPinterestCatalog();
      toast.success(
        `${result.item_count} products submitted for Pinterest feed ingestion.`,
      );
      setPinterest(await fetchAdminPinterestCatalogSummary());
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSyncing(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
            Sales channels
          </p>
          <h1 className="font-heading text-3xl font-bold">Meta catalog</h1>
          <p className="mt-2 text-sm text-muted">
            Review Ayokah&apos;s Facebook and Instagram catalog and sync products
            that sellers have enabled.
          </p>
        </div>
        <Button
          type="button"
          loading={syncing}
          disabled={syncing || !summary?.configured}
          onClick={sync}
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Sync products now
        </Button>
      </header>

      {loading ? (
        <p className="text-sm text-muted">Loading Meta catalog status...</p>
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Connection", summary.configured ? "Configured" : "Needs setup"],
              ["Enabled items", summary.enabled_items],
              ["Items with errors", summary.items_with_errors],
              [
                "Last sync",
                summary.last_sync_at
                  ? new Date(summary.last_sync_at).toLocaleString()
                  : "Never",
              ],
            ].map(([label, value]) => (
              <article key={String(label)} className="admin-metric-card">
                <span className="admin-metric-card__icon">
                  {summary.configured ? (
                    <Check className="size-5" aria-hidden="true" />
                  ) : (
                    <Share2 className="size-5" aria-hidden="true" />
                  )}
                </span>
                <p className="mt-4 text-sm text-muted">{label}</p>
                <p className="admin-metric-card__value">{String(value)}</p>
              </article>
            ))}
          </div>

          <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-heading text-xl font-bold">
                      Microsoft Shopping
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Reuses the same seller-enabled products and identifiers.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    loading={syncing}
                    disabled
                    onClick={syncMicrosoft}
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Sync Microsoft
                  </Button>
                </div>
                <div className="grid gap-3 text-sm sm:grid-cols-3">
                  <p>
                    Connection:{" "}
                    <strong>
                      {microsoft?.configured ? "Configured" : "Needs setup"}
                    </strong>
                  </p>
                  <p>
                    Enabled: <strong>{microsoft?.enabled_items ?? 0}</strong>
                  </p>
                  <p>
                    Errors: <strong>{microsoft?.items_with_errors ?? 0}</strong>
                  </p>
                </div>
                <p className="text-xs text-muted">
                  Required backend variables: MICROSOFT_ADS_CLIENT_ID,
                  MICROSOFT_ADS_CLIENT_SECRET, MICROSOFT_ADS_DEVELOPER_TOKEN,
                  MICROSOFT_ADS_CUSTOMER_ID, MICROSOFT_ADS_ACCOUNT_ID,
                  MICROSOFT_MERCHANT_ID, MICROSOFT_REFRESH_TOKEN.
                </p>
              </section>

          <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-heading text-xl font-bold">
                  Pinterest Catalog
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Daily hosted feed with optional on-demand ingestion.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                loading={syncing}
                disabled
                onClick={syncPinterest}
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Ingest feed
              </Button>
            </div>
            <div className="grid gap-3 text-sm sm:grid-cols-3">
              <p>
                Connection:{" "}
                <strong>
                  {pinterest?.configured ? "Configured" : "Needs setup"}
                </strong>
              </p>
              <p>
                Enabled: <strong>{pinterest?.enabled_items ?? 0}</strong>
              </p>
              <p>
                Errors: <strong>{pinterest?.items_with_errors ?? 0}</strong>
              </p>
            </div>
            <p className="text-sm text-muted">
              Feed URL:{" "}
              <code>
                {pinterest?.feed_url ?? "Set Pinterest feed environment variables"}
              </code>
            </p>
            <p className="text-xs text-muted">
              Configure this as a CSV data source with Basic Authentication in
              Pinterest Catalogs. Pinterest must be able to claim
              ayokah.co.uk, so seller product links and the business account
              must be attached to Ayokah’s marketplace domain.
            </p>
          </section>

          <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
            <h2 className="font-heading text-xl font-bold">Required setup</h2>
            {!summary.configured && (
              <p className="rounded-xl border border-tertiary/20 bg-tertiary/5 p-4 text-sm text-tertiary">
                Configure the Meta app, Business ID, catalog ID, and a
                system-user access token in backend environment variables.
              </p>
            )}
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-semibold">Hosted feed URL</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 text-muted">
                  <code className="wrap-break-words">
                    {summary.feed_url
                      ? `${summary.feed_url}?token=…`
                      : "Set META_FEED_BASE_URL and META_CATALOG_FEED_TOKEN"}
                  </code>
                  {summary.feed_url && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="min-h-9 px-3 text-xs"
                      onClick={copyFeedUrl}
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                      Copy template
                    </Button>
                  )}
                </dd>
              </div>
              <div>
                <dt className="font-semibold">Environment variables</dt>
                <dd className="mt-1 text-muted">
                  META_APP_ID, META_BUSINESS_ID, META_CATALOG_ID,
                  META_ACCESS_TOKEN, META_CATALOG_FEED_TOKEN, META_FEED_BASE_URL.
                </dd>
              </div>
              <div>
                <dt className="font-semibold">Recommended process</dt>
                <dd className="mt-1 text-muted">
                  Use a scheduled replace feed for the catalog baseline and
                  Items Batch for price and availability changes. Meta must
                  approve the app, Business, permissions, and catalog terms
                  before production ads.
                </dd>
              </div>
            </dl>
          </section>
        </>
      ) : null}
    </section>
  );
}
