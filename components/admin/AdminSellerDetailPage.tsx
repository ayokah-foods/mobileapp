"use client";

import { useState } from "react";
import axios from "axios";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import { Card, PagedTable, Row, StatCard, money } from "@/components/admin/AdminPeopleParts";
import { StatusPill, humanise } from "@/components/admin/StatusPill";
import { UserActionsPanel } from "@/components/admin/UserActionsPanel";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import {
  fetchOwnerList,
  fetchPeopleItem,
  fetchSubPage,
  setShopStatus,
  type KycRow,
  type SellerDetail,
  type SellerItemRow,
  type SellerListingRow,
  type ShipmentRow,
} from "@/services/adminPeople";

const SHOP_STATUSES = ["active", "inactive", "vacation", "suspended"];
const ITEM_FILTERS = [
  { label: "All ordered items", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Processing", value: "processing" },
  { label: "Shipped", value: "shipped" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Refunded", value: "refunded" },
];

const listingColumns: DataTableColumn<SellerListingRow>[] = [
  {
    key: "title",
    header: "Item",
    primary: true,
    cell: (l) => (
      <div>
        <p className="font-medium">{l.title}</p>
        <p className="text-xs text-muted">{l.shop_name}</p>
      </div>
    ),
  },
  { key: "status", header: "Status", cell: (l) => <StatusPill status={l.status} /> },
  {
    key: "price",
    header: "Price",
    cell: (l) => formatMoney(l.sales_price ?? l.regular_price, l.currency),
  },
  { key: "stock", header: "Stock", cell: (l) => l.stock_quantity },
  { key: "added", header: "Added", cell: (l) => formatDate(l.created_at) },
];

const itemColumns: DataTableColumn<SellerItemRow>[] = [
  {
    key: "title",
    header: "Item",
    primary: true,
    cell: (i) => (
      <div>
        <p className="font-medium">{i.title}</p>
        <p className="text-xs text-muted">
          {i.order_number} · {formatDate(i.created_at)}
        </p>
      </div>
    ),
  },
  { key: "qty", header: "Qty", cell: (i) => i.quantity },
  { key: "total", header: "Total", cell: (i) => <b>{formatMoney(i.total_price, i.currency)}</b> },
  { key: "status", header: "Status", cell: (i) => <StatusPill status={i.status} /> },
];

const shipmentColumns: DataTableColumn<ShipmentRow>[] = [
  {
    key: "ref",
    header: "Shipment",
    primary: true,
    cell: (s) => (
      <div>
        <p className="font-medium">{s.reference}</p>
        <p className="text-xs text-muted">{formatDate(s.created_at)}</p>
      </div>
    ),
  },
  { key: "provider", header: "Carrier", cell: (s) => <span className="capitalize">{s.provider}</span> },
  { key: "tracking", header: "Tracking", cell: (s) => s.tracking_number ?? "—" },
  { key: "cost", header: "Cost", cell: (s) => formatMoney(s.total_gbp, "GBP") },
  { key: "status", header: "Status", cell: (s) => <StatusPill status={s.status} /> },
];

const kycColumns: DataTableColumn<KycRow>[] = [
  { key: "status", header: "Status", primary: true, cell: (k) => <StatusPill status={k.verification_status} /> },
  { key: "type", header: "Entity", cell: (k) => <span className="capitalize">{k.entity_type}</span> },
  {
    key: "identity",
    header: "Identity",
    cell: (k) => `${k.identity_type?.replaceAll("_", " ") ?? "—"} · ${k.identity_verified ? "verified" : "not verified"}`,
  },
  {
    key: "docs",
    header: "Documents",
    cell: (k) =>
      [k.has_identity_document && "ID", k.has_business_document && "Business"].filter(Boolean).join(" · ") || "None",
  },
  { key: "reason", header: "Rejection reason", cell: (k) => k.rejection_reason ?? "—" },
  { key: "verified", header: "Verified on", cell: (k) => formatDate(k.verified_at) },
];

function ShopStatusSelect({
  shopId,
  status,
  onChanged,
}: {
  shopId: number;
  status: string;
  onChanged: () => void;
}) {
  const mutation = useMutation({
    mutationFn: (next: string) => setShopStatus(shopId, next),
    onSuccess: () => {
      toast.success("Shop status updated.");
      onChanged();
    },
    onError: (error) => {
      const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
      toast.error(typeof detail === "string" ? detail : "Could not update the shop.");
    },
  });
  return (
    <SelectDropdown
      aria-label="Shop status"
      value={status}
      disabled={mutation.isPending}
      onChange={(event) => mutation.mutate(event.target.value)}
      options={SHOP_STATUSES.map((value) => ({ label: humanise(value), value }))}
    />
  );
}

export default function AdminSellerDetailPage({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const [itemFilter, setItemFilter] = useState("");
  const key = ["admin-seller", id];
  const { data, error, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => fetchPeopleItem<SellerDetail>(`sellers/${id}`),
  });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: key });
    void queryClient.invalidateQueries({ queryKey: ["admin-people"] });
  };

  if (isLoading) return <p className="p-6 text-sm text-muted">Loading seller…</p>;
  if (error || !data)
    return (
      <p role="alert" className="p-6 text-sm">
        This seller could not be loaded.
      </p>
    );
  const { stats } = data;
  const count = (status: string) => stats.items_by_status[status] ?? 0;

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <Link
        href="/admin/people/shops"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Sellers &amp; shops
      </Link>

      <header className="flex flex-wrap items-center gap-3">
        <h2 className="font-heading text-2xl font-bold">{data.name}</h2>
        <StatusPill status={data.is_active ? "active" : "inactive"} />
        {data.verification_status ? <StatusPill status={data.verification_status} /> : null}
      </header>

      <div className="flex gap-3 overflow-x-auto pb-1 [&>*]:min-w-44 [&>*]:flex-1">
        <StatCard label="Items listed" value={`${stats.active_listings_count} / ${stats.listings_count}`} />
        <StatCard label="Delivered sales" value={money(stats.sales_total)} />
        <StatCard label="Refunded items" value={<>{count("refunded")}<span className="block text-xs font-normal text-muted">{money(stats.refunded_total)}</span></>} />
        <StatCard label="Cancelled items" value={<>{count("cancelled")}<span className="block text-xs font-normal text-muted">{money(stats.cancelled_total)}</span></>} />
        <StatCard label="Paid out" value={money(stats.paid_out_total)} />
        <StatCard label="Pending payout" value={money(stats.pending_payout_total)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <PagedTable
            title="Items listed"
            queryKey={["admin-seller-listings", id]}
            fetcher={(p) => fetchSubPage<SellerListingRow>(`sellers/${id}/listings`, p)}
            columns={listingColumns}
            getKey={(l) => l.id}
            emptyMessage="No items listed."
          />
          <PagedTable
            title="Ordered items"
            queryKey={["admin-seller-items", id, itemFilter]}
            fetcher={(p) =>
              fetchSubPage<SellerItemRow>(`sellers/${id}/items`, { ...p, status: itemFilter })
            }
            columns={itemColumns}
            getKey={(i) => i.id}
            emptyMessage="No items in this state."
            toolbar={
              <div className="w-48">
                <SelectDropdown
                  aria-label="Item status"
                  value={itemFilter}
                  onChange={(event) => setItemFilter(event.target.value)}
                  options={ITEM_FILTERS}
                />
              </div>
            }
          />
          <PagedTable
            title="Shipments"
            queryKey={["admin-seller-shipments", id]}
            fetcher={(p) => fetchSubPage<ShipmentRow>(`sellers/${id}/shipments`, p)}
            columns={shipmentColumns}
            getKey={(s) => s.id}
            emptyMessage="No shipments booked."
          />
          <OwnerTable<KycRow> title="Identity / KYC" endpoint="kyc" id={id} columns={kycColumns} />
        </div>

        <aside className="space-y-5">
          <Card title="Details">
            <dl>
              <Row name="Email" value={<span className="inline-flex items-center gap-1"><Mail className="size-3.5" aria-hidden="true" />{data.email}</span>} />
              <Row name="Phone" value={data.phone ? <span className="inline-flex items-center gap-1"><Phone className="size-3.5" aria-hidden="true" />{data.phone}</span> : "—"} />
              <Row name="Email verified" value={data.email_verified_at ? formatDate(data.email_verified_at) : "No"} />
              <Row name="Joined" value={formatDate(data.created_at)} />
            </dl>
          </Card>

          <Card title="Shops">
            <ul className="space-y-4">
              {data.shops.map((shop) => (
                <li key={shop.id} className="space-y-2">
                  <p className="text-sm font-semibold">
                    {shop.name} {shop.is_verified ? <span className="text-xs font-normal text-muted">· verified</span> : null}
                  </p>
                  <ShopStatusSelect shopId={shop.id} status={shop.status} onChanged={refresh} />
                </li>
              ))}
              {data.shops.length === 0 ? <li className="text-sm text-muted">No shop yet.</li> : null}
            </ul>
          </Card>

          <Card title="Shipping">
            <dl>
              <Row
                name="Wallet balance"
                value={
                  stats.shipping_wallet_balance === null || !stats.shipping_wallet_currency
                    ? "No wallet"
                    : formatMoney(stats.shipping_wallet_balance, stats.shipping_wallet_currency)
                }
              />
              <Row name="Shipments booked" value={stats.shipments_count} />
            </dl>
          </Card>

          <UserActionsPanel
            userId={data.id}
            isActive={data.is_active}
            emailVerified={data.email_verified}
            hasPhone={Boolean(data.phone)}
            canDelete={false}
            onChanged={refresh}
            onDeleted={refresh}
          />
        </aside>
      </div>
    </div>
  );
}

function OwnerTable<T extends { id: number }>({
  title,
  endpoint,
  id,
  columns,
}: {
  title: string;
  endpoint: "kyc" | "payout-accounts";
  id: number;
  columns: DataTableColumn<T>[];
}) {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["admin-seller-owner", endpoint, id],
    queryFn: () => fetchOwnerList<T>(endpoint, id),
  });
  return (
    <section className="space-y-3">
      <h3 className="font-heading text-lg font-bold">{title}</h3>
      <DataTable
        caption={title}
        columns={columns}
        rows={data?.items ?? []}
        getRowKey={(row) => row.id}
        isLoading={isFetching}
        error={error ? `${title} could not be loaded.` : null}
        onRetry={() => void refetch()}
        emptyMessage="Nothing on file."
      />
    </section>
  );
}
