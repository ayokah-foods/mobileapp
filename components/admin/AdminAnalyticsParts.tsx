"use client";

import type { ReactNode } from "react";
import type {
  AnalyticsBreakdown as AnalyticsBreakdownRow,
  AnalyticsDayPoint,
} from "@/services/adminAnalytics";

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
