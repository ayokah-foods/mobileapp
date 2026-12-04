"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/common/Button";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";

const PAGE_SIZES = [10, 25, 50];

export interface GrowthListFilters {
  page: number;
  pageSize: number;
  searchInput: string;
  search: string;
  status: string;
  setSearchInput: (value: string) => void;
  setStatus: (value: string) => void;
  setPage: (value: number) => void;
  setPageSize: (value: number) => void;
}

export function useGrowthListFilters(): GrowthListFilters {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(PAGE_SIZES[0]);
  const [searchInput, setSearchInputState] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatusState] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  return {
    page,
    pageSize,
    searchInput,
    search,
    status,
    setSearchInput: setSearchInputState,
    setStatus: (value) => {
      setStatusState(value);
      setPage(1);
    },
    setPage,
    setPageSize: (value) => {
      setPageSizeState(value);
      setPage(1);
    },
  };
}

export function GrowthList<T>({
  title,
  description,
  searchLabel,
  searchPlaceholder,
  statusLabel,
  statuses,
  filters,
  rows,
  columns,
  getRowKey,
  onRowClick,
  total,
  isLoading,
  isError,
  onRetry,
  emptyMessage,
  toolbarExtra,
  children,
}: {
  title: string;
  description: string;
  searchLabel: string;
  searchPlaceholder: string;
  statusLabel: string;
  statuses: string[];
  filters: GrowthListFilters;
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  total: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  emptyMessage: string;
  toolbarExtra?: ReactNode;
  children?: ReactNode;
}) {
  const statusOptions = [
    { label: "All statuses", value: "" },
    ...statuses.map((status) => ({
      label: status.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase()),
      value: status,
    })),
  ];

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
      <header>
        <h2 className="font-heading text-2xl font-bold">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_10rem_auto]">
        <TextInput
          aria-label={searchLabel}
          placeholder={searchPlaceholder}
          value={filters.searchInput}
          onChange={(event) => filters.setSearchInput(event.target.value)}
          leftIcon={<Search className="size-4" />}
        />
        <SelectDropdown
          aria-label={statusLabel}
          value={filters.status}
          onChange={(event) => filters.setStatus(event.target.value)}
          options={statusOptions}
        />
        <SelectDropdown
          aria-label="Rows per page"
          value={String(filters.pageSize)}
          onChange={(event) => filters.setPageSize(Number(event.target.value))}
          options={PAGE_SIZES.map((value) => ({
            label: `${value} per page`,
            value: String(value),
          }))}
        />
        {toolbarExtra}
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={getRowKey}
        onRowClick={onRowClick}
        isLoading={isLoading}
        error={isError ? `Could not load ${title.toLowerCase()}.` : null}
        onRetry={isError ? onRetry : undefined}
        emptyMessage={emptyMessage}
        caption={title}
        pagination={{
          page: filters.page,
          limit: filters.pageSize,
          total,
          onPageChange: filters.setPage,
        }}
      />
      {children}
    </div>
  );
}

export function GrowthDetail({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-background p-5 shadow-sm">
      <h3 className="font-heading text-lg font-semibold">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function GrowthDeleteConfirmation({
  title,
  message,
  loading,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="growth-delete-title"
        className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl"
      >
        <h3 id="growth-delete-title" className="font-heading text-lg font-bold">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="tertiary"
            loading={loading}
            onClick={onConfirm}
          >
            Delete permanently
          </Button>
        </div>
      </section>
    </div>
  );
}
