"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { formatMoney } from "@/components/admin/AdminOrdersPage";
import { fetchPeopleItem, type CurrencyTotal, type SellerDetail } from "@/services/adminPeople";

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-background p-5">
      <h3 className="font-heading text-lg font-bold">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Row({ name, value }: { name: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
      <dt className="text-muted">{name}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
    </div>
  );
}

export const money = (totals: CurrencyTotal[]) =>
  totals.length ? (
    <>
      {totals.map((t) => (
        <span key={t.currency} className="block">
          {formatMoney(t.total, t.currency)}
        </span>
      ))}
    </>
  ) : (
    "—"
  );

export function StatCard({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <div className="mt-2 font-heading text-xl font-bold">{value}</div>
    </div>
  );
}

export function PagedTable<T>({
  title,
  queryKey,
  fetcher,
  columns,
  getKey,
  onRowClick,
  toolbar,
  emptyMessage,
}: {
  title: string;
  queryKey: unknown[];
  fetcher: (params: { limit: number; offset: number }) => Promise<{
    items: T[];
    total: number;
  }>;
  columns: DataTableColumn<T>[];
  getKey: (row: T) => number;
  onRowClick?: (row: T) => void;
  toolbar?: ReactNode;
  emptyMessage?: string;
}) {
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: [...queryKey, page],
    queryFn: () => fetcher({ limit, offset: (page - 1) * limit }),
    placeholderData: (previous) => previous,
  });
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-heading text-lg font-bold">{title}</h3>
        {toolbar}
      </div>
      <DataTable
        caption={title}
        columns={columns}
        rows={data?.items ?? []}
        getRowKey={getKey}
        onRowClick={onRowClick}
        isLoading={isFetching}
        error={error ? `${title} could not be loaded.` : null}
        onRetry={() => void refetch()}
        emptyMessage={emptyMessage ?? "Nothing here yet."}
        pagination={{ page, limit, total: data?.total ?? 0, onPageChange: setPage }}
      />
    </section>
  );
}

export function SellerFilterChip({
  sellerId,
  clearHref,
}: {
  sellerId: number;
  clearHref: string;
}) {
  const { data } = useQuery({
    queryKey: ["admin-seller", sellerId],
    queryFn: () => fetchPeopleItem<SellerDetail>(`sellers/${sellerId}`),
  });
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="rounded-full bg-surface px-3 py-1 font-medium">
        Seller: {data?.name ?? `#${sellerId}`}
      </span>
      <Link href={`/admin/people/sellers/${sellerId}`} className="underline">
        View seller
      </Link>
      <Link href={clearHref} className="text-muted underline">
        Clear filter
      </Link>
    </div>
  );
}
