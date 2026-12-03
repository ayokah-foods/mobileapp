"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Hide this column in the mobile card layout. */
  hideOnMobile?: boolean;
  /** Render as the card heading on mobile and without a label. */
  primary?: boolean;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyMessage?: string;
  caption: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    onPageChange: (page: number) => void;
  };
}

/** Table on larger screens; stacked cards on mobile. */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  onRowClick,
  isLoading = false,
  error,
  onRetry,
  emptyMessage = "Nothing to show yet.",
  caption,
  pagination,
}: DataTableProps<T>) {
  const primary = columns.find((column) => column.primary) ?? columns[0];
  const secondary = columns.filter(
    (column) => column !== primary && !column.hideOnMobile,
  );
  const pageCount = pagination
    ? Math.max(1, Math.ceil(pagination.total / pagination.limit))
    : 1;

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-border p-6 text-sm">
        <p>{error}</p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-lg border border-border px-3 py-2 font-semibold"
          >
            Try again
          </button>
        ) : null}
      </div>
    );
  }

  if (isLoading && rows.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-14 animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
        {emptyMessage}
      </p>
    );
  }

  const clickable = onRowClick
    ? "cursor-pointer transition-colors hover:bg-surface focus-visible:bg-surface focus-visible:outline-none"
    : "";
  const rowProps = (row: T) =>
    onRowClick
      ? {
          tabIndex: 0,
          onClick: () => onRowClick(row),
          onKeyDown: (event: React.KeyboardEvent) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onRowClick(row);
            }
          },
        }
      : {};

  return (
    <div className={isLoading ? "opacity-60 transition-opacity" : ""}>
      <div className="hidden overflow-x-auto rounded-2xl border border-border md:block">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-surface text-xs uppercase tracking-wide text-muted">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`px-4 py-3 font-semibold ${column.className ?? ""}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={getRowKey(row)} className={clickable} {...rowProps(row)}>
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-4 py-3 align-middle ${column.className ?? ""}`}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-3 md:hidden" aria-label={caption}>
        {rows.map((row) => (
          <li
            key={getRowKey(row)}
            className={`rounded-2xl border border-border p-4 ${clickable}`}
            {...rowProps(row)}
          >
            <div className="font-semibold">{primary.cell(row)}</div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {secondary.map((column) => (
                <div key={column.key} className="min-w-0">
                  <dt className="text-xs text-muted">{column.header}</dt>
                  <dd className="mt-0.5 break-words">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {pagination ? (
        <nav
          aria-label="Pagination"
          className="mt-4 flex items-center justify-between gap-3 text-sm"
        >
          <span className="text-muted">
            Page {pagination.page} of {pageCount} · {pagination.total} total
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Previous page"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              className="flex size-10 items-center justify-center rounded-lg border border-border disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next page"
              disabled={pagination.page >= pageCount}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              className="flex size-10 items-center justify-center rounded-lg border border-border disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
