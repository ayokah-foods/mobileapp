"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { formatDate, formatMoney, orderColumns } from "@/components/admin/AdminOrdersPage";
import { Card, PagedTable, Row, StatCard, money } from "@/components/admin/AdminPeopleParts";
import { StatusPill } from "@/components/admin/StatusPill";
import { UserActionsPanel } from "@/components/admin/UserActionsPanel";
import type { DataTableColumn } from "@/components/common/DataTable";
import { fetchAdminOrders } from "@/services/adminOrders";
import {
  fetchPeopleItem,
  fetchSubPage,
  type CustomerDetail,
  type TransactionRow,
} from "@/services/adminPeople";

const transactionColumns: DataTableColumn<TransactionRow>[] = [
  {
    key: "ref",
    header: "Reference",
    primary: true,
    cell: (t) => (
      <div>
        <p className="font-medium">{t.reference}</p>
        <p className="text-xs text-muted">{formatDate(t.created_at)}</p>
      </div>
    ),
  },
  { key: "gateway", header: "Gateway", cell: (t) => <span className="capitalize">{t.gateway}</span> },
  { key: "amount", header: "Amount", cell: (t) => <b>{formatMoney(t.amount, t.currency)}</b> },
  { key: "status", header: "Status", cell: (t) => <StatusPill status={t.status} /> },
  { key: "order", header: "Order", cell: (t) => (t.order_id ? `#${t.order_id}` : "—") },
];

export default function AdminCustomerDetailPage({ id }: { id: number }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const key = ["admin-customer", id];
  const { data, error, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => fetchPeopleItem<CustomerDetail>(`customers/${id}`),
  });

  if (isLoading) return <p className="p-6 text-sm text-muted">Loading customer…</p>;
  if (error || !data)
    return (
      <p role="alert" className="p-6 text-sm">
        This customer could not be loaded.
      </p>
    );
  const { stats } = data;

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <Link
        href="/admin/people/customers"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Customers
      </Link>

      <header className="flex flex-wrap items-center gap-3">
        <h2 className="font-heading text-2xl font-bold">{data.name}</h2>
        <StatusPill status={data.is_active ? "active" : "inactive"} />
      </header>

      <div className="flex gap-3 overflow-x-auto pb-1 [&>*]:min-w-44 [&>*]:flex-1">
        <StatCard label="Orders" value={stats.orders_count} />
        <StatCard label="Paid orders" value={stats.paid_orders_count} />
        <StatCard label="Total spent" value={money(stats.total_spent)} />
        <StatCard label="Average order" value={money(stats.average_order_value)} />
        <StatCard label="Transactions" value={stats.transactions_count} />
        <StatCard label="Refunded" value={money(stats.refunded_total)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Card title="Orders by status">
            {Object.keys(stats.orders_by_status).length ? (
              <ul className="flex flex-wrap gap-2">
                {Object.entries(stats.orders_by_status).map(([status, count]) => (
                  <li key={status} className="flex items-center gap-2 text-sm">
                    <StatusPill status={status} />
                    <b>{count}</b>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No orders yet.</p>
            )}
          </Card>

          <PagedTable
            title="Orders"
            queryKey={["admin-customer-orders", id]}
            fetcher={(p) => fetchAdminOrders({ ...p, user_id: id })}
            columns={orderColumns}
            getKey={(o) => o.id}
            onRowClick={(o) => router.push(`/admin/orders/${o.id}`)}
            emptyMessage="This customer hasn’t placed an order."
          />
          <PagedTable
            title="Transactions"
            queryKey={["admin-customer-transactions", id]}
            fetcher={(p) => fetchSubPage<TransactionRow>(`customers/${id}/transactions`, p)}
            columns={transactionColumns}
            getKey={(t) => t.id}
            emptyMessage="No payment transactions."
          />
        </div>

        <aside className="space-y-5">
          <Card title="Details">
            <dl>
              <Row name="Email" value={<span className="inline-flex items-center gap-1"><Mail className="size-3.5" aria-hidden="true" />{data.email}</span>} />
              <Row name="Phone" value={data.phone ? <span className="inline-flex items-center gap-1"><Phone className="size-3.5" aria-hidden="true" />{data.phone}</span> : "—"} />
              <Row name="Email verified" value={data.email_verified_at ? formatDate(data.email_verified_at) : "No"} />
              <Row name="Phone verified" value={data.phone_verified_at ? formatDate(data.phone_verified_at) : "No"} />
              <Row name="Joined" value={formatDate(data.created_at)} />
              <Row name="Last order" value={formatDate(stats.last_order_at)} />
              <Row name="Failed payments" value={stats.failed_count} />
            </dl>
          </Card>
          <UserActionsPanel
            userId={data.id}
            isActive={data.is_active}
            emailVerified={data.email_verified}
            hasPhone={Boolean(data.phone)}
            canDelete
            onChanged={() => {
              void queryClient.invalidateQueries({ queryKey: key });
              void queryClient.invalidateQueries({ queryKey: ["admin-people"] });
            }}
            onDeleted={() => {
              void queryClient.invalidateQueries({ queryKey: ["admin-people"] });
              router.replace("/admin/people/customers");
            }}
          />
        </aside>
      </div>
    </div>
  );
}
