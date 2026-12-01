"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  ArrowDownToLine,
  CalendarClock,
  ChartNoAxesCombined,
  Mail,
  PackageSearch,
  RefreshCw,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import {
  downloadSellerReport,
  emailSellerReport,
  fetchSellerReportAvailability,
  fetchSellerReportHistoryItem,
  generateSellerReport,
  type SellerReportCardData,
  type SellerReportHistoryItem,
} from "@/services/sellerReport";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 2,
  }).format(amount);
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (detail && typeof detail === "object" && "message" in detail) {
      const message = detail.message;
      if (typeof message === "string") return message;
    }
  }
  if (error instanceof Error) return error.message;
  return "We could not complete that request. Please try again.";
}

function SummaryMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold text-foreground">
        {value}
      </p>
      <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
    </div>
  );
}

function ReportContent({ report }: { report: SellerReportCardData }) {
  const stats = report.stats;
  const isMonthly = report.report_period === "monthly";
  const currentPeriodLabel = isMonthly ? "Last calendar month" : "This week";
  const previousPeriodLabel = isMonthly ? "Month before" : "Previous 7 days";
  const revenueText = stats.revenue_current_period.length
    ? stats.revenue_current_period
        .map((item) => formatCurrency(item.amount))
        .join(" · ")
    : "No paid revenue";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          {isMonthly ? "Monthly performance" : "7-day performance"}
        </p>
        <p className="mt-2 text-sm leading-6 text-foreground">{report.summary}</p>
        <p className="mt-3 text-xs text-muted">
          Activity from {formatDate(report.period_start)} to{" "}
          {formatDate(report.period_end)}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryMetric
          label={`Paid orders · ${currentPeriodLabel}`}
          value={String(stats.orders_current_period)}
          detail={`${stats.orders_previous_period} in the ${previousPeriodLabel.toLowerCase()}`}
        />
        <SummaryMetric
          label={`Units sold · ${currentPeriodLabel}`}
          value={String(stats.units_sold_current_period)}
          detail={`${stats.units_sold_previous_period} in the ${previousPeriodLabel.toLowerCase()}`}
        />
        <SummaryMetric
          label={`Revenue · ${currentPeriodLabel}`}
          value={revenueText}
          detail={
            stats.revenue_previous_period.length
              ? `${previousPeriodLabel}: ${stats.revenue_previous_period
                  .map((item) => formatCurrency(item.amount))
                  .join(" · ")}`
              : `No paid revenue in the ${previousPeriodLabel.toLowerCase()}`
          }
        />
        {stats.reviews_last_30_days > 0 && (
          <SummaryMetric
            label="Recent reviews"
            value={
              stats.average_rating_last_30_days === null
                ? String(stats.reviews_last_30_days)
                : `${stats.average_rating_last_30_days.toFixed(1)} / 5`
            }
            detail={`${stats.reviews_last_30_days} in the last 30 days`}
          />
        )}
      </div>

      {report.recommendations.length > 0 && (
        <section aria-labelledby="seller-report-actions" className="space-y-3">
          <h3
            id="seller-report-actions"
            className="font-heading text-lg font-bold text-foreground"
          >
            Suggested next steps
          </h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {report.recommendations.map((recommendation, index) => (
              <article
                key={`${recommendation.title}-${index}`}
                className="rounded-2xl border border-border bg-background p-4"
              >
                <h4 className="font-semibold text-foreground">
                  {recommendation.title}
                </h4>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {recommendation.action}
                </p>
                <ul className="mt-3 space-y-1 border-t border-border pt-3">
                  {recommendation.evidence.map((item, evidenceIndex) => (
                    <li
                      key={`${evidenceIndex}-${item}`}
                      className="ml-4 list-disc text-xs leading-5 text-muted"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}

      {(report.search_signals.length > 0 ||
        report.price_comparisons.length > 0) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {report.search_signals.length > 0 && (
            <section
              aria-labelledby="seller-report-searches"
              className="rounded-2xl border border-border bg-background p-4"
            >
              <div className="flex items-center gap-2">
                <PackageSearch
                  size={18}
                  className="text-primary"
                  aria-hidden="true"
                />
                <h3
                  id="seller-report-searches"
                  className="font-heading font-bold text-foreground"
                >
                  Search signals
                </h3>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted">
                Repeated searches matched to your shop in the last 30 days.
              </p>
              <ul className="mt-3 space-y-2">
                {report.search_signals.map((signal) => (
                  <li
                    key={`${signal.query}-${signal.category_name}`}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <span className="text-foreground">{signal.query}</span>
                    <span className="shrink-0 text-xs text-muted">
                      {signal.search_count} searches
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {report.price_comparisons.length > 0 && (
            <section
              aria-labelledby="seller-report-prices"
              className="rounded-2xl border border-border bg-background p-4"
            >
              <div className="flex items-center gap-2">
                <ChartNoAxesCombined
                  size={18}
                  className="text-primary"
                  aria-hidden="true"
                />
                <h3
                  id="seller-report-prices"
                  className="font-heading font-bold text-foreground"
                >
                  Category price benchmark
                </h3>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted">
                Median price for active listings in the same category and item
                type. Use as a guide, not an exact product match.
              </p>
              <ul className="mt-3 space-y-3">
                {report.price_comparisons.slice(0, 5).map((comparison) => (
                  <li
                    key={comparison.listing_id}
                    className="border-t border-border pt-3 first:border-0 first:pt-0"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {comparison.listing_title}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      Your price {formatCurrency(comparison.current_price)}
                      {" · "}category median{" "}
                      {formatCurrency(comparison.competitor_median_price)}
                      {" · "}
                      {comparison.comparable_listing_count} active listings
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {report.category_performance.length > 0 && (
        <section
          aria-labelledby="seller-report-categories"
          className="rounded-2xl border border-border bg-background p-4"
        >
          <h3
            id="seller-report-categories"
            className="font-heading font-bold text-foreground"
          >
            Category performance
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="pb-2 pr-4 font-medium">Category</th>
                  <th className="pb-2 pr-4 font-medium">Orders</th>
                  <th className="pb-2 pr-4 font-medium">
                    Units · {currentPeriodLabel}
                  </th>
                  <th className="pb-2 font-medium">
                    Units · {previousPeriodLabel}
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.category_performance.map((category) => (
                  <tr
                    key={category.category_name}
                    className="border-t border-border"
                  >
                    <td className="py-2 pr-4 font-medium text-foreground">
                      {category.category_name}
                    </td>
                    <td className="py-2 pr-4 text-muted">
                      {category.orders_current_period}
                    </td>
                    <td className="py-2 pr-4 text-muted">
                      {category.units_sold_current_period}
                    </td>
                    <td className="py-2 text-muted">
                      {category.units_sold_previous_period}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default function SellerReportCard() {
  const [reportPeriod, setReportPeriod] = useState<"weekly" | "monthly">(
    "weekly",
  );
  const [report, setReport] = useState<SellerReportCardData | null>(null);
  const [selectedReport, setSelectedReport] =
    useState<SellerReportCardData | null>(null);
  const [history, setHistory] = useState<SellerReportHistoryItem[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [loadingReportId, setLoadingReportId] = useState<number | null>(null);
  const [nextAvailableAt, setNextAvailableAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchSellerReportAvailability(controller.signal)
      .then((availability) => {
        if (controller.signal.aborted) return;
        setReport(availability.report);
        if (availability.report) {
          setReportPeriod(availability.report.report_period);
        }
        setSelectedReport(null);
        setSelectedReportId(null);
        setHistory(availability.reports);
        setNextAvailableAt(availability.next_available_at);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(requestError));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [loadAttempt]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const generated = await generateSellerReport(reportPeriod);
      setReport(generated);
      setReportPeriod(generated.report_period);
      setSelectedReport(null);
      setSelectedReportId(null);
      if (generated.report_period === "monthly") {
        const generatedDate = new Date(generated.generated_at);
        setNextAvailableAt(
          new Date(
            Date.UTC(
              generatedDate.getUTCFullYear(),
              generatedDate.getUTCMonth() + 1,
              1,
            ),
          ).toISOString(),
        );
      } else {
        setNextAvailableAt(
          new Date(
            new Date(generated.generated_at).getTime() +
              7 * 24 * 60 * 60 * 1000,
          ).toISOString(),
        );
      }
      toast.success(
        `Your ${generated.report_period} seller report is ready.`,
      );
      try {
        const availability = await fetchSellerReportAvailability();
        setHistory(availability.reports);
        setNextAvailableAt(availability.next_available_at);
      } catch (historyError: unknown) {
        toast.error(
          `The report was generated, but its history could not be refreshed: ${getErrorMessage(historyError)}`,
        );
      }
    } catch (requestError: unknown) {
      if (
        axios.isAxiosError(requestError) &&
        requestError.response?.status === 429
      ) {
        const detail: unknown = requestError.response.data?.detail;
        if (detail && typeof detail === "object" && "next_available_at" in detail) {
          const value = detail.next_available_at;
          if (typeof value === "string") setNextAvailableAt(value);
        }
        toast.error(getErrorMessage(requestError));
      } else {
        toast.error(getErrorMessage(requestError));
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectReport = async (item: SellerReportHistoryItem) => {
    if (item.report_id === null || (item.is_latest && report)) {
      setSelectedReport(null);
      setSelectedReportId(null);
      return;
    }

    setLoadingReportId(item.report_id);
    try {
      const historicalReport = await fetchSellerReportHistoryItem(item.report_id);
      setSelectedReport(historicalReport);
      setSelectedReportId(item.report_id);
    } catch (requestError: unknown) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setLoadingReportId(null);
    }
  };

  const handleEmail = async () => {
    setEmailing(true);
    try {
      await emailSellerReport();
      toast.success("The report was sent to your account email.");
    } catch (requestError: unknown) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setEmailing(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await downloadSellerReport();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ayokah-${report?.report_period ?? "weekly"}-seller-report.html`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Your report download has started.");
    } catch (requestError: unknown) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setDownloading(false);
    }
  };

  const waitMessage = nextAvailableAt
    ? `Your next report is available ${formatDate(nextAvailableAt)}.`
    : "You can generate one report per reporting cycle.";
  const displayedReport = selectedReport ?? report;

  return (
    <section
      aria-labelledby="seller-weekly-report"
      className="space-y-5 rounded-3xl border border-border bg-surface p-5 sm:p-7"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles size={21} aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="seller-weekly-report"
                className="font-heading text-xl font-bold text-foreground sm:text-2xl"
              >
                Seller report card
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                Weekly or monthly
              </span>
            </div>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
              Choose a weekly or monthly view of orders, units, and revenue,
              then get evidence-backed actions to improve sales.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <label
            htmlFor="seller-report-period"
            className="text-xs font-medium text-muted"
          >
            Report period
          </label>
          <div className="flex flex-wrap gap-2">
            <select
              id="seller-report-period"
              value={reportPeriod}
              onChange={(event) => {
                if (
                  event.target.value === "weekly" ||
                  event.target.value === "monthly"
                ) {
                  setReportPeriod(event.target.value);
                }
              }}
              disabled={loading || generating}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <Button
              type="button"
              onClick={handleGenerate}
              loading={generating}
              disabled={loading}
              className="shrink-0"
            >
              <TrendingUp size={17} aria-hidden="true" />
              Generate my report
            </Button>
          </div>
        </div>
      </div>

      <p className="flex items-center gap-2 text-xs text-muted">
        <CalendarClock size={15} aria-hidden="true" />
        {waitMessage}
      </p>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-foreground">
            Report status couldn’t load:{" "}
            <span className="text-muted">{error}</span>
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setLoading(true);
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Try again
          </Button>
        </div>
      )}

      {loading ? (
        <div
          className="h-28 animate-pulse rounded-2xl bg-background"
          role="status"
          aria-label="Loading weekly report"
        />
      ) : (
        <>
          {history.length > 0 && (
            <section
              aria-labelledby="seller-report-history"
              className="space-y-3"
            >
              <h3
                id="seller-report-history"
                className="font-heading text-lg font-bold text-foreground"
              >
                Report history
              </h3>
              <ul className="max-h-72 space-y-2 overflow-y-auto">
                {history.map((item) => {
                  const isSelected =
                    item.is_latest && selectedReportId === null
                      ? true
                      : item.report_id === selectedReportId;
                  return (
                    <li key={item.report_id ?? "latest-unarchived"}>
                      <button
                        type="button"
                        onClick={() => void handleSelectReport(item)}
                        disabled={loadingReportId !== null}
                        aria-pressed={isSelected}
                        className={`w-full rounded-xl border p-3 text-left transition-colors disabled:cursor-wait disabled:opacity-70 ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border bg-background hover:border-primary/50"
                        }`}
                      >
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {item.is_latest
                              ? "Latest report"
                              : `${item.report_period === "monthly" ? "Monthly" : "Weekly"} report`}
                          </span>
                          <time
                            dateTime={item.generated_at}
                            className="text-xs text-muted"
                          >
                            {formatDate(item.generated_at)}
                          </time>
                        </span>
                        <span className="mt-1 block line-clamp-2 text-sm text-muted">
                          {item.summary}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {displayedReport ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <Star size={14} className="text-primary" aria-hidden="true" />
                {selectedReportId === null
                  ? `Latest report generated ${formatDate(displayedReport.generated_at)}`
                  : `Previous report generated ${formatDate(displayedReport.generated_at)}`}
                {selectedReportId !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReport(null);
                      setSelectedReportId(null);
                    }}
                    className="font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    Back to latest
                  </button>
                )}
              </div>
              <ReportContent report={displayedReport} />
              {selectedReportId === null && report && (
                <div className="rounded-2xl border border-border bg-background p-4">
                  <h3 className="font-semibold text-foreground">
                    How would you like to keep a copy?
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    Email it to your registered account address or download a
                    self-contained HTML report you can save or print.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      loading={emailing}
                      disabled={downloading}
                      onClick={handleEmail}
                    >
                      <Mail size={17} aria-hidden="true" />
                      Email my report
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      loading={downloading}
                      disabled={emailing}
                      onClick={handleDownload}
                    >
                      <ArrowDownToLine size={17} aria-hidden="true" />
                      Download report
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-background p-5 text-sm leading-6 text-muted">
              {history.length > 0
                ? "Choose a report above to view its details."
                : "Generate a report to compare paid orders, units sold, and revenue with the previous reporting period. Recommendations and other insights appear when the available data supports them."}
            </div>
          )}
        </>
      )}
    </section>
  );
}
