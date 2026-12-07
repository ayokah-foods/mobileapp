"use client";

import { useEffect, useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  fetchAdminMicrosoftCatalogSummary,
  fetchAdminPinterestCatalogSummary,
  type MicrosoftCatalogSummary,
  type PinterestCatalogSummary,
} from "@/services/metaCatalog";

type ChannelSummary = MicrosoftCatalogSummary | PinterestCatalogSummary;
type Channel = "microsoft" | "pinterest";

const channelDetails = {
  microsoft: {
    title: "Microsoft Shopping",
    description:
      "See how many products sellers chose to share on Microsoft Shopping.",
  },
  pinterest: {
    title: "Pinterest",
    description:
      "See how many products sellers chose to share on Pinterest.",
  },
} satisfies Record<Channel, { title: string; description: string }>;

function dateText(value: string | null) {
  if (!value) return "Not sent yet";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function AdminOtherCatalogChannelPage({
  channel,
}: {
  channel: Channel;
}) {
  const [loadedState, setLoadedState] = useState<{
    channel: Channel;
    summary: ChannelSummary | null;
    error: boolean;
  } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const request =
      channel === "microsoft"
        ? fetchAdminMicrosoftCatalogSummary()
        : fetchAdminPinterestCatalogSummary();

    request
      .then((result) => {
        if (active) setLoadedState({ channel, summary: result, error: false });
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error(`Could not load ${channel} catalog status.`, error);
        setLoadedState({ channel, summary: null, error: true });
      });

    return () => {
      active = false;
    };
  }, [channel, reloadKey]);

  const details = channelDetails[channel];
  const stateMatchesChannel = loadedState?.channel === channel;
  const summary = stateMatchesChannel ? loadedState.summary : null;
  const loading = !stateMatchesChannel;
  const loadError = stateMatchesChannel && loadedState.error;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">Sales channels</p>
        <h1 className="font-heading text-3xl font-bold">{details.title}</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted">
          {details.description}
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
          <p className="text-sm">We couldn’t load the {details.title} status.</p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setLoadedState(null);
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
                    ? `${details.title} is connected`
                    : `${details.title} needs to be set up`}
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  {summary.configured
                    ? "Sellers decide which products to share. If a product or connection needs attention, ask the seller or your platform administrator for help."
                    : "Please ask your platform administrator to finish setting up this channel."}
                </p>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3" aria-label={`${details.title} status`}>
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
        </>
      ) : null}
    </section>
  );
}
