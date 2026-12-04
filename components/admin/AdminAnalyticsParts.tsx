"use client";

import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/common/Button";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import type {
  AnalyticsBreakdown as AnalyticsBreakdownRow,
  AnalyticsDayPoint,
  AnalyticsDays,
} from "@/services/adminAnalytics";

export function AnalyticsReportSection({ children }: { children: ReactNode }) {
  return (
    <section className="mt-8 rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-6">
      {children}
    </section>
  );
}

export function AnalyticsReportHeader({
  eyebrow,
  icon,
  title,
  description,
  days,
  onDaysChange,
  isFetching,
  onRefresh,
}: {
  eyebrow: string;
  icon?: ReactNode;
  title: string;
  description: string;
  days: AnalyticsDays;
  onDaysChange: (days: AnalyticsDays) => void;
  isFetching: boolean;
  onRefresh: () => void;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <div className="flex items-center gap-2 text-primary">
          {icon}
          <p className="text-xs font-bold uppercase tracking-[0.14em]">
            {eyebrow}
          </p>
        </div>
        <h2 className="mt-2 font-heading text-xl font-bold text-foreground">
          {title}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>
      </div>
      <div className="flex items-center gap-2">
        <SelectDropdown
          aria-label="Reporting period"
          value={String(days)}
          options={[
            { label: "7 days", value: "7" },
            { label: "30 days", value: "30" },
            { label: "90 days", value: "90" },
          ]}
          onChange={(event) =>
            onDaysChange(Number(event.target.value) as AnalyticsDays)
          }
          containerClassName="w-full sm:w-36"
          className="min-h-12 text-sm"
        />
        <Button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label={`Refresh ${title.toLowerCase()}`}
          variant="outline"
          className="size-12 min-h-12 p-0"
        >
          <RefreshCw
            size={24}
            strokeWidth={2.25}
            className={isFetching ? "animate-spin" : ""}
            aria-hidden="true"
          />
        </Button>
      </div>
    </header>
  );
}

export function AnalyticsPrivacyNote({ children }: { children: ReactNode }) {
  return (
    <aside className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
      <p className="font-semibold">Restricted analytics view</p>
      <div className="mt-1 text-muted">{children}</div>
    </aside>
  );
}

export function AnalyticsTrendChart({
  title,
  points,
}: {
  title: string;
  points: AnalyticsDayPoint[];
}) {
  const width = 720;
  const height = 190;
  const padding = 12;
  const maximum = Math.max(1, ...points.map((point) => point.count));
  const coordinates = points.map((point, index) => {
    const x =
      points.length < 2
        ? width / 2
        : padding + (index * (width - padding * 2)) / (points.length - 1);
    const y =
      height -
      padding -
      (point.count / maximum) * (height - padding * 2);
    return { ...point, x, y };
  });
  const firstDate = points[0]?.date;
  const lastDate = points.at(-1)?.date;

  return (
    <section className="rounded-2xl border border-border bg-background p-5">
      <h3 className="font-heading text-lg font-bold">{title}</h3>
      {points.length === 0 ? (
        <p className="mt-4 rounded-xl bg-surface p-4 text-sm text-muted">
          No activity was recorded for this period.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${title} line chart`}
            className="mt-4 h-48 w-full overflow-visible text-primary"
          >
            <line
              x1={padding}
              y1={height - padding}
              x2={width - padding}
              y2={height - padding}
              stroke="currentColor"
              opacity="0.2"
            />
            <polyline
              points={coordinates.map(({ x, y }) => `${x},${y}`).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {coordinates.map((point) => (
              <circle
                key={point.date}
                cx={point.x}
                cy={point.y}
                r="3"
                fill="currentColor"
              >
                <title>
                  {point.date}: {point.count}
                </title>
              </circle>
            ))}
          </svg>
          <ol className="sr-only">
            {points.map((point) => (
              <li key={point.date}>
                {point.date}: {point.count}
              </li>
            ))}
          </ol>
          <div className="flex justify-between text-xs text-muted">
            <span>{firstDate}</span>
            <span>{lastDate}</span>
          </div>
        </>
      )}
    </section>
  );
}

export function AnalyticsBreakdown({
  title,
  rows,
}: {
  title: string;
  rows: AnalyticsBreakdownRow[];
}) {
  const maximum = Math.max(1, ...rows.map((row) => row.count));
  return (
    <section className="rounded-2xl border border-border bg-background p-5">
      <h3 className="font-heading text-lg font-bold">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No data to display.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate text-muted">{row.label}</span>
                <span className="shrink-0 font-semibold">{row.count}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(row.count / maximum) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
