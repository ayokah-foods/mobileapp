"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search } from "lucide-react";
import { orderColumns } from "@/components/admin/AdminOrdersPage";
import { DataTable } from "@/components/common/DataTable";
import { TextInput } from "@/components/common/TextInput";
import { fetchAdminOrders } from "@/services/adminOrders";

const RECENT_LIMIT = 10;

export function AdminRecentOrders() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["admin-orders", "recent", search],
    queryFn: () =>
      fetchAdminOrders({ limit: RECENT_LIMIT, offset: 0, search }),
    placeholderData: (previous) => previous,
  });

  return (
    <section className="rounded-2xl border border-border bg-background p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-heading text-xl font-bold">Recent orders</h3>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
        >
          See more <ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="mt-4 sm:max-w-sm">
        <TextInput
          aria-label="Search recent orders"
          placeholder="Search reference, email or name"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          leftIcon={<Search className="size-4" />}
        />
      </div>
      <div className="mt-4">
        <DataTable
          caption="Recent orders"
          columns={orderColumns}
          rows={data?.items ?? []}
          getRowKey={(order) => order.id}
          onRowClick={(order) => router.push(`/admin/orders/${order.id}`)}
          isLoading={isFetching}
          error={error ? "Orders could not be loaded." : null}
          onRetry={() => void refetch()}
          emptyMessage={
            search ? "No orders match your search." : "No orders yet."
          }
        />
      </div>
    </section>
  );
}
