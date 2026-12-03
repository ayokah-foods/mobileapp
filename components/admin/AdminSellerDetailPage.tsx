"use client";

import axios from "axios";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import { Card, Row, StatCard, money } from "@/components/admin/AdminPeopleParts";
import { StatusPill, humanise } from "@/components/admin/StatusPill";
import { AccountToggle, UserActionsPanel } from "@/components/admin/UserActionsPanel";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import {
  fetchOwnerList,
  fetchPeopleItem,
  setShopStatus,
  type KycRow,
  type SellerDetail,
} from "@/services/adminPeople";

const SHOP_STATUSES = ["active", "inactive", "vacation", "suspended"];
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

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-heading text-2xl font-bold">{data.name}</h2>
          <StatusPill status={data.is_active ? "active" : "inactive"} />
          {data.verification_status ? <StatusPill status={data.verification_status} /> : null}
        </div>
        <AccountToggle
          userId={data.id}
          isActive={data.is_active}
          emailVerified={data.email_verified}
          onChanged={refresh}
        />
      </header>

      <div className="flex gap-3 overflow-x-auto pb-1 [&>*]:min-w-44 [&>*]:flex-1">
        <StatCard label="Items listed" value={`${stats.active_listings_count} / ${stats.listings_count}`} />
        <StatCard label="Delivered sales" value={money(stats.sales_total)} />
        <StatCard label="Refunded items" value={<>{count("refunded")}<span className="block text-xs font-normal text-muted">{money(stats.refunded_total)}</span></>} />
        <StatCard label="Cancelled items" value={<>{count("cancelled")}<span className="block text-xs font-normal text-muted">{money(stats.cancelled_total)}</span></>} />
        <StatCard label="Paid out" value={money(stats.paid_out_total)} />
        <StatCard label="Pending payout" value={money(stats.pending_payout_total)} />
        <StatCard
          label="Shipping wallet"
          value={
            stats.shipping_wallet_balance === null
              ? "No wallet"
              : formatMoney(stats.shipping_wallet_balance, "GBP")
          }
        />
        <StatCard label="Shipments booked" value={stats.shipments_count} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Card title="Items, orders and shipments">
            <ul className="grid gap-3 sm:grid-cols-3">
              {[
                { label: "Items", hint: `${stats.listings_count} listed`, href: `/admin/items?seller_id=${id}` },
                { label: "Orders", hint: `${Object.values(stats.items_by_status).reduce((a, b) => a + b, 0)} ordered items`, href: `/admin/orders?seller_id=${id}` },
                { label: "Shipments", hint: `${stats.shipments_count} booked`, href: `/admin/shipments?seller_id=${id}` },
              ].map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="block rounded-xl border border-border p-4 hover:bg-surface">
                    <p className="font-semibold">{link.label}</p>
                    <p className="text-sm text-muted">{link.hint}</p>
                    <p className="mt-2 text-xs font-semibold text-primary">View all →</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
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
                <li key={shop.id} className="flex items-center justify-between gap-3">
                  <p className="min-w-0 text-sm font-semibold">
                    {shop.name} {shop.is_verified ? <span className="text-xs font-normal text-muted">· verified</span> : null}
                  </p>
                  <div className="w-36 shrink-0">
                    <ShopStatusSelect shopId={shop.id} status={shop.status} onChanged={refresh} />
                  </div>
                </li>
              ))}
              {data.shops.length === 0 ? <li className="text-sm text-muted">No shop yet.</li> : null}
            </ul>
          </Card>

          <UserActionsPanel
            userId={data.id}
            isActive={data.is_active}
            emailVerified={data.email_verified}
            hasPhone={Boolean(data.phone)}
            canDelete={false}
            showAccount={false}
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
