"use client";

import { useEffect, useState } from "react";
import { Check, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  fetchAdminMetaCatalogSummary,
  syncAdminMetaCatalog,
  type MetaCatalogSummary,
} from "@/services/metaCatalog";

type SyncFeedback = {
  tone: "success" | "warning" | "error";
  message: string;
};

function errorText(error: unknown) {
  console.error("Could not load or send Facebook and Instagram products.", error);
  return "We couldn’t complete that request. Please try again.";
}

function dateText(value: string | null) {
  if (!value) return "Not sent yet";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function AdminMetaCatalogPage() {
  const [summary, setSummary] = useState<MetaCatalogSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<SyncFeedback | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchAdminMetaCatalogSummary()
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((error: unknown) => {
        if (active) {
          errorText(error);
          setLoadError(true);
        }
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
    setSyncFeedback(null);
    try {
      const result = await syncAdminMetaCatalog();
      let feedback: SyncFeedback;
      if (result.error_count > 0) {
        feedback = {
          tone: "warning",
          message: `${result.error_count} products need attention. Ask the sellers to check their product details, then send again.`,
        };
      } else if (result.item_count === 0) {
        feedback = {
          tone: "success",
          message: "There are no product changes to send right now.",
        };
      } else {
        feedback = {
          tone: "success",
          message: "The latest product updates were sent to Facebook and Instagram.",
        };
      }

      try {
        setSummary(await fetchAdminMetaCatalogSummary());
      } catch (error) {
        errorText(error);
        feedback = {
          tone: feedback.tone === "success" ? "warning" : feedback.tone,
          message: `${feedback.message} We couldn’t refresh the status; please reload this page.`,
        };
      }
      setSyncFeedback(feedback);
    } catch (error) {
      setSyncFeedback({ tone: "error", message: errorText(error) });
    } finally {
      setSyncing(false);
    }
  }

  const setupNeeded = summary !== null && !summary.configured;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">Sales channels</p>
        <h1 className="font-heading text-3xl font-bold">
          Facebook &amp; Instagram
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted">
          Send products selected by sellers to Àyòkáh&apos;s Facebook and
          Instagram shops.
        </p>
      </header>

      {loading ? (
        <p className="text-sm text-muted" role="status">
          Checking the connection…
        </p>
      ) : loadError ? (
        <div
          className="rounded-2xl border border-border bg-background p-5"
          role="alert"
        >
          <p className="text-sm">
            We couldn’t load the Facebook and Instagram status.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setLoading(true);
              setLoadError(false);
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
              setupNeeded
                ? "border-tertiary/30 bg-tertiary/5"
                : "border-primary/30 bg-primary/5"
            }`}
            aria-live="polite"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 text-primary">
                {setupNeeded ? (
                  <TriangleAlert size={20} aria-hidden="true" />
                ) : (
                  <Check size={20} aria-hidden="true" />
                )}
              </span>
              <div>
                <h2 className="font-semibold">
                  {setupNeeded
                    ? "Connection needs to be set up"
                    : "Facebook and Instagram are connected"}
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  {setupNeeded
                    ? "Please ask your platform administrator to finish setting up this connection."
                    : "Sellers choose which products to share. To include a product, ask its seller to turn on sharing. After sellers save, send the selected products below."}
                </p>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3" aria-label="Catalog status">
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
              <p className="text-sm text-muted">Last update attempt</p>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {dateText(summary.last_sync_at)}
              </p>
            </article>
          </section>

          <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-xl font-bold">
                Send selected products
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Send the products sellers chose to share. If any products need
                changes, ask the sellers to review their details.
              </p>
            </div>
            <Button
              type="button"
              loading={syncing}
              disabled={syncing || !summary.configured}
              onClick={sendSelectedProducts}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              {syncing ? "Sending products…" : "Send selected products"}
            </Button>
            {summary.configured && summary.enabled_items === 0 && (
              <p className="text-sm text-muted">
                No products are currently selected. Sending also applies
                changes to products sellers have stopped sharing.
              </p>
            )}
            {syncFeedback && (
              <p
                role={syncFeedback.tone === "error" ? "alert" : "status"}
                className={`rounded-xl border p-4 text-sm ${
                  syncFeedback.tone === "success"
                    ? "border-primary/30 bg-primary/5"
                    : "border-tertiary/30 bg-tertiary/5"
                }`}
              >
                {syncFeedback.message}
              </p>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}
