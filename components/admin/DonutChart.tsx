"use client";

import { useState } from "react";

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

const SIZE = 200;
const STROKE = 28;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function DonutChart({
  segments,
  totalLabel,
  ariaLabel,
}: {
  segments: DonutSegment[];
  totalLabel: string;
  ariaLabel: string;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const visible = segments.filter((segment) => segment.value > 0);
  const total = visible.reduce((sum, segment) => sum + segment.value, 0);
  const active = visible.find((segment) => segment.key === activeKey) ?? null;
  const format = new Intl.NumberFormat();

  if (total === 0) {
    return <p className="text-sm text-muted">No data yet.</p>;
  }

  const arcs = visible.map((segment, index) => {
    const before = visible
      .slice(0, index)
      .reduce((sum, item) => sum + item.value, 0);
    return {
      segment,
      length: (segment.value / total) * CIRCUMFERENCE,
      offset: (before / total) * CIRCUMFERENCE,
    };
  });

  const percent = (value: number) => `${Math.round((value / total) * 100)}%`;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative size-52 shrink-0">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={ariaLabel}
          className="size-full -rotate-90 touch-manipulation"
          onPointerLeave={() => setActiveKey(null)}
        >
          {arcs.map(({ segment, length, offset: start }) => (
            <circle
              key={segment.key}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={segment.color}
              strokeWidth={activeKey === segment.key ? STROKE + 6 : STROKE}
              strokeDasharray={`${Math.max(length - 2, 0)} ${CIRCUMFERENCE}`}
              strokeDashoffset={-start}
              opacity={activeKey && activeKey !== segment.key ? 0.45 : 1}
              tabIndex={0}
              aria-label={`${segment.label}: ${format.format(segment.value)} (${percent(segment.value)})`}
              className="cursor-pointer outline-none transition-all duration-150"
              onPointerEnter={() => setActiveKey(segment.key)}
              onPointerDown={() => setActiveKey(segment.key)}
              onFocus={() => setActiveKey(segment.key)}
              onBlur={() => setActiveKey(null)}
            />
          ))}
        </svg>
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
        >
          <span className="text-3xl font-bold">
            {format.format(active ? active.value : total)}
          </span>
          <span className="max-w-24 text-xs text-muted">
            {active
              ? `${active.label} · ${percent(active.value)}`
              : totalLabel}
          </span>
        </div>
      </div>

      <ul className="grid w-full gap-2">
        {visible.map((segment) => (
          <li key={segment.key}>
            <button
              type="button"
              onPointerEnter={() => setActiveKey(segment.key)}
              onPointerLeave={() => setActiveKey(null)}
              onFocus={() => setActiveKey(segment.key)}
              onBlur={() => setActiveKey(null)}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-left text-sm transition-colors ${
                activeKey === segment.key
                  ? "border-primary bg-surface"
                  : "border-border"
              }`}
            >
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              <span className="flex-1 font-medium">{segment.label}</span>
              <span className="font-bold">{format.format(segment.value)}</span>
              <span className="w-10 text-right text-xs text-muted">
                {percent(segment.value)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
