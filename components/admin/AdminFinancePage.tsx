"use client";

import Link from "next/link";
import { useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Search } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import { Card, Row } from "@/components/admin/AdminPeopleParts";
import { StatusPill, humanise } from "@/components/admin/StatusPill";
import { Button } from "@/components/common/Button";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextArea } from "@/components/common/TextArea";
import {
  fetchFinanceList,
  fetchPayoutRequest,
  resolvePayoutRequest,
  type CommissionEntry,
  type FinanceKind,
  type FinanceRow,
  type FinanceWallet,
  type PaymentTransaction,
  type PayoutLineItem,
  type PayoutRequest,
  type WalletTransaction,
} from "@/services/adminFinance";

const TITLES: Record<FinanceKind, string> = {
  "payment-transactions": "Payment transactions",
  wallets: "Wallets",
  "wallet-transactions": "Wallet transactions",
  commissions: "Commissions",
  "payout-requests": "Payout requests",
};
const FINANCE_CURRENCY = "GBP";

const DESCRIPTIONS: Record<FinanceKind, string> = {
  "payment-transactions": "Gateway payment records. This ledger is read-only.",
  wallets: "Current and pending balances by account. Wallet records are read-only.",
  "wallet-transactions": "Immutable wallet ledger with balances before and after each entry.",
  commissions: "Commission amounts recorded on payout line items; not editable.",
  "payout-requests": "Seller withdrawal requests and their audited processing history.",
};

const FILTERS: Record<FinanceKind, { label: string; value: string }[]> = {
  "payment-transactions": [
    { label: "All statuses", value: "" },
    { label: "Pending", value: "pending" },
    { label: "Succeeded", value: "succeeded" },
    { label: "Failed", value: "failed" },
    { label: "Refunded", value: "refunded" },
  ],
  wallets: [
    { label: "All wallets", value: "" },
    { label: "Active", value: "active" },
    { label: "Frozen", value: "frozen" },
    { label: "Suspended", value: "suspended" },
  ],
  "wallet-transactions": [
    { label: "All statuses", value: "" },
    { label: "Pending", value: "pending" },
    { label: "Completed", value: "completed" },
    { label: "Failed", value: "failed" },
    { label: "Cancelled", value: "cancelled" },
  ],
  commissions: [
    { label: "All entries", value: "" },
    { label: "Available", value: "available" },
    { label: "Pending payout", value: "pending" },
    { label: "Paid", value: "paid" },
    { label: "Rejected", value: "rejected" },
    { label: "Transferred", value: "transferred" },
  ],
  "payout-requests": [
    { label: "All requests", value: "" },
    { label: "Pending", value: "pending" },
    { label: "Paid", value: "paid" },
    { label: "Rejected", value: "rejected" },
  ],
};

const isPayment = (row: FinanceRow): row is PaymentTransaction => "gateway" in row;
const isWallet = (row: FinanceRow): row is FinanceWallet => "pending_balance" in row;
const isWalletTransaction = (row: FinanceRow): row is WalletTransaction =>
  "wallet_id" in row;
const isCommission = (row: FinanceRow): row is CommissionEntry =>
  "commission_amount" in row && "item_title" in row;
const isPayout = (row: FinanceRow): row is PayoutRequest =>
  "net_amount" in row;

function columnsFor(kind: FinanceKind): DataTableColumn<FinanceRow>[] {
  switch (kind) {
    case "payment-transactions":
      return [
        {
          key: "reference",
          header: "Transaction",
          primary: true,
          cell: (row) =>
            isPayment(row) ? (
              <div>
                <p className="font-medium">{row.reference}</p>
                <p className="text-xs text-muted">{row.gateway_reference ?? "No gateway reference"}</p>
              </div>
            ) : null,
        },
        { key: "gateway", header: "Gateway", cell: (row) => isPayment(row) ? humanise(row.gateway) : "—" },
        { key: "amount", header: "Amount", cell: (row) => isPayment(row) ? <b>{formatMoney(row.amount, FINANCE_CURRENCY)}</b> : "—" },
        { key: "status", header: "Status", cell: (row) => isPayment(row) ? <StatusPill status={row.status} /> : "—" },
        { key: "order", header: "Order", cell: (row) => isPayment(row) ? row.order_reference ?? "—" : "—" },
        { key: "customer", header: "Customer", cell: (row) => isPayment(row) ? row.customer_name ?? row.customer_email ?? "—" : "—" },
        { key: "created", header: "Created", cell: (row) => isPayment(row) ? formatDate(row.created_at) : "—" },
      ];
    case "wallets":
      return [
        {
          key: "owner",
          header: "Wallet owner",
          primary: true,
          cell: (row) =>
            isWallet(row) ? (
              <div>
                <p className="font-medium">{row.owner_name}</p>
                <p className="text-xs text-muted">{row.owner_email}</p>
              </div>
            ) : null,
        },
        { key: "balance", header: "Available", cell: (row) => isWallet(row) ? <b>{formatMoney(row.balance, FINANCE_CURRENCY)}</b> : "—" },
        { key: "pending", header: "Pending", cell: (row) => isWallet(row) ? formatMoney(row.pending_balance, FINANCE_CURRENCY) : "—" },
        { key: "status", header: "Status", cell: (row) => isWallet(row) ? <StatusPill status={row.status} /> : "—" },
        { key: "transactions", header: "Entries", cell: (row) => isWallet(row) ? row.transactions_count : "—" },
        {
          key: "activity",
          header: "Last activity",
          cell: (row) =>
            isWallet(row) ? (
              <Link
                href={`/admin/finance/wallet-transactions?wallet_id=${row.id}`}
                className="font-medium text-primary underline-offset-2 hover:underline"
              >
                {formatDate(row.last_transaction_at)}
              </Link>
            ) : "—",
        },
      ];
    case "wallet-transactions":
      return [
        {
          key: "reference",
          header: "Entry",
          primary: true,
          cell: (row) => isWalletTransaction(row) ? (
            <div>
              <p className="font-medium">{row.reference}</p>
              <p className="text-xs text-muted">{row.description ?? humanise(row.type)}</p>
            </div>
          ) : "—",
        },
        { key: "owner", header: "Wallet owner", cell: (row) => isWalletTransaction(row) ? row.owner_name : "—" },
        { key: "type", header: "Type", cell: (row) => isWalletTransaction(row) ? humanise(row.type) : "—" },
        { key: "amount", header: "Amount", cell: (row) => isWalletTransaction(row) ? <b>{formatMoney(row.amount, FINANCE_CURRENCY)}</b> : "—" },
        {
          key: "balance",
          header: "Balance change",
          cell: (row) => isWalletTransaction(row) ? (
            <span>{formatMoney(row.balance_before, FINANCE_CURRENCY)} → {formatMoney(row.balance_after, FINANCE_CURRENCY)}</span>
          ) : "—",
        },
        { key: "status", header: "Status", cell: (row) => isWalletTransaction(row) ? <StatusPill status={row.status} /> : "—" },
        { key: "created", header: "Created", cell: (row) => isWalletTransaction(row) ? formatDate(row.created_at) : "—" },
      ];
    case "commissions":
      return [
        {
          key: "item",
          header: "Commission entry",
          primary: true,
          cell: (row) => isCommission(row) ? (
            <div>
              <p className="font-medium">{row.item_title}</p>
              <p className="text-xs text-muted">{row.payout_reference ?? "Shipping earnings transfer"}</p>
            </div>
          ) : "—",
        },
        { key: "seller", header: "Seller", cell: (row) => isCommission(row) ? row.seller_name : "—" },
        { key: "order", header: "Order", cell: (row) => isCommission(row) ? row.order_reference : "—" },
        { key: "gross", header: "Gross", cell: (row) => isCommission(row) ? formatMoney(row.gross_amount, FINANCE_CURRENCY) : "—" },
        { key: "commission", header: "Commission", cell: (row) => isCommission(row) ? <b>{formatMoney(row.commission_amount, FINANCE_CURRENCY)}</b> : "—" },
        { key: "status", header: "Payout status", cell: (row) => isCommission(row) ? <StatusPill status={row.payout_status ?? "transferred"} /> : "—" },
      ];
    case "payout-requests":
      return [
        {
          key: "reference",
          header: "Request",
          primary: true,
          cell: (row) => isPayout(row) ? (
            <Link
              href={`/admin/finance/payout-requests/${row.id}`}
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              {row.reference}
            </Link>
          ) : "—",
        },
        { key: "seller", header: "Seller", cell: (row) => isPayout(row) ? row.owner_name ?? row.owner_email ?? "—" : "—" },
        { key: "gross", header: "Gross", cell: (row) => isPayout(row) ? formatMoney(row.gross_amount, FINANCE_CURRENCY) : "—" },
        { key: "commission", header: "Commission", cell: (row) => isPayout(row) ? formatMoney(row.commission_amount, FINANCE_CURRENCY) : "—" },
        { key: "net", header: "Net payout", cell: (row) => isPayout(row) ? <b>{formatMoney(row.net_amount, FINANCE_CURRENCY)}</b> : "—" },
        { key: "status", header: "Status", cell: (row) => isPayout(row) ? <StatusPill status={row.status} /> : "—" },
        { key: "created", header: "Requested", cell: (row) => isPayout(row) ? formatDate(row.created_at) : "—" },
      ];
  }
}

export function AdminFinancePage({
  kind,
  walletId,
}: {
  kind: FinanceKind;
  walletId?: number;
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const limit = 25;
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["admin-finance", kind, walletId, page, search, status],
    queryFn: () =>
      fetchFinanceList<FinanceRow>(kind, {
        limit,
        offset: (page - 1) * limit,
        search,
        status,
        walletId,
      }),
    placeholderData: (previous) => previous,
  });
  const columns = columnsFor(kind);

  return (
    <section className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Finance · Audit view</p>
        <h2 className="mt-1 font-heading text-3xl font-bold">{TITLES[kind]}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{DESCRIPTIONS[kind]}</p>
      </header>
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-4 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            aria-label={`Search ${TITLES[kind].toLowerCase()}`}
            placeholder="Search reference, seller, customer or order"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="min-h-12 w-full rounded-xl border border-border bg-surface pl-10 pr-3 text-[16px] text-foreground outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
        <div className="w-full sm:w-56">
          <SelectDropdown
            aria-label="Filter by status"
            options={FILTERS[kind]}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>
      {walletId ? (
        <p className="text-sm text-muted">
          Showing ledger entries for wallet #{walletId}.{" "}
          <Link href="/admin/finance/wallet-transactions" className="font-medium text-primary hover:underline">
            Clear wallet filter
          </Link>
        </p>
      ) : null}
      <DataTable
        caption={TITLES[kind]}
        columns={columns}
        rows={data?.items ?? []}
        getRowKey={(row) => row.id}
        isLoading={isFetching}
        error={error ? `${TITLES[kind]} could not be loaded.` : null}
        onRetry={() => void refetch()}
        emptyMessage={`No ${TITLES[kind].toLowerCase()} found.`}
        pagination={{
          page,
          limit,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
      />
      <p className="text-xs text-muted">
        Financial entries are presented as stored. Do not treat this screen as a place to edit or delete ledger records.
      </p>
    </section>
  );
}

function errorText(error: unknown) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : "Could not process this payout request.";
}

export function AdminPayoutRequestDetailPage({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [confirmAction, setConfirmAction] = useState<"paid" | "rejected" | null>(
    null,
  );
  const key = ["admin-finance-payout", id];
  const { data, error, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => fetchPayoutRequest(id),
  });
  const resolve = useMutation({
    mutationFn: (action: "paid" | "rejected") =>
      resolvePayoutRequest(id, action, note.trim() || undefined),
    onSuccess: async (_, action) => {
      toast.success(action === "paid" ? "Payout marked as paid." : "Payout rejected and returned to available earnings.");
      setNote("");
      setConfirmAction(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: ["admin-finance"] }),
      ]);
    },
    onError: (reason) => toast.error(errorText(reason)),
  });

  if (isLoading) return <p className="p-6 text-sm text-muted">Loading payout request…</p>;
  if (error || !data) return <p role="alert" className="p-6 text-sm">This payout request could not be loaded.</p>;

  return (
    <section className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <Link href="/admin/finance/payout-requests" className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Payout requests
      </Link>
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="font-heading text-2xl font-bold">{data.reference}</h2>
        <StatusPill status={data.status} />
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card title="Payout summary">
            <dl>
              <Row name="Seller" value={data.owner_name} />
              <Row name="Email" value={data.owner_email} />
              <Row name="Shop" value={data.shop_name ?? "—"} />
              <Row name="Gross" value={formatMoney(data.gross_amount, FINANCE_CURRENCY)} />
              <Row name="Commission" value={formatMoney(data.commission_amount, FINANCE_CURRENCY)} />
              <Row name="Net payout" value={<b>{formatMoney(data.net_amount, FINANCE_CURRENCY)}</b>} />
              <Row name="Requested" value={formatDate(data.created_at)} />
            </dl>
          </Card>
          <Card title={`Line items (${data.items.length})`}>
            {data.items.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[38rem] text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase text-muted">
                    <tr>
                      <th className="py-2 pr-3">Item / order</th>
                      <th className="py-2 pr-3">Item status</th>
                      <th className="py-2 pr-3">Gross</th>
                      <th className="py-2">Commission</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item: PayoutLineItem) => (
                      <tr key={item.id} className="border-b border-border last:border-0">
                        <td className="py-3 pr-3">
                          <p className="font-medium">{item.item_title}</p>
                          <Link href={`/admin/orders/${item.order_id}`} className="text-xs text-primary hover:underline">
                            {item.order_reference}
                          </Link>
                        </td>
                        <td className="py-3 pr-3"><StatusPill status={item.item_status} /></td>
                        <td className="py-3 pr-3">{formatMoney(item.gross_amount, FINANCE_CURRENCY)}</td>
                        <td className="py-3">{formatMoney(item.commission_amount, FINANCE_CURRENCY)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted">No payout line items are attached to this request.</p>
            )}
          </Card>
          {data.allowed_actions.length ? (
            <Card title="Audited action">
              <p className="text-sm text-muted">
                Processing records the admin, timestamp and decision. Rejections preserve the original line items and return the earnings to the seller’s available balance.
              </p>
              <p className="mt-2 text-sm font-medium">
                Marking this as paid records a manual payout; it does not initiate a bank transfer.
              </p>
              <div className="mt-4 space-y-3">
                <TextArea
                  aria-label="Payout decision note"
                  placeholder="Note (required when rejecting; saved with the decision)"
                  rows={3}
                  maxLength={1000}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={confirmAction === "paid" ? "outline" : "primary"}
                    loading={resolve.isPending && resolve.variables === "paid"}
                    disabled={resolve.isPending}
                    onClick={() =>
                      confirmAction === "paid"
                        ? resolve.mutate("paid")
                        : setConfirmAction("paid")
                    }
                  >
                    {confirmAction === "paid" ? "Confirm paid" : "Mark as paid"}
                  </Button>
                  <Button
                    variant="outline"
                    loading={resolve.isPending && resolve.variables === "rejected"}
                    disabled={resolve.isPending || !note.trim()}
                    onClick={() =>
                      confirmAction === "rejected"
                        ? resolve.mutate("rejected")
                        : setConfirmAction("rejected")
                    }
                  >
                    {confirmAction === "rejected"
                      ? "Confirm rejection"
                      : "Reject request"}
                  </Button>
                  {confirmAction ? (
                    <Button
                      variant="ghost"
                      disabled={resolve.isPending}
                      onClick={() => setConfirmAction(null)}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          ) : null}
        </div>
        <aside className="space-y-6">
          <Card title="Payout destination snapshot">
            <dl>
              <Row name="Bank" value={data.bank_name ?? "—"} />
              <Row name="Account name" value={data.account_name ?? "—"} />
            </dl>
            <details className="mt-3 rounded-xl border border-border p-3">
              <summary className="cursor-pointer text-sm font-semibold text-primary">
                Reveal payout destination
              </summary>
              <dl className="mt-3">
                <Row name="Account number" value={data.account_number ?? data.account_hint} />
                <Row name="Bank code" value={data.bank_code ?? "—"} />
                <Row name="IBAN" value={data.iban ?? "—"} />
                <Row name="Routing number" value={data.routing_number ?? "—"} />
                <Row name="SWIFT / BIC" value={data.swift_bic ?? "—"} />
                <Row name="Country" value={data.country_code ?? "—"} />
              </dl>
            </details>
            <p className="mt-3 text-xs text-muted">This is the destination snapshot recorded when the seller requested payout.</p>
          </Card>
          <Card title="Processing audit">
            <dl>
              <Row name="Status" value={<StatusPill status={data.status} />} />
              <Row name="Processed by" value={data.processor_name ?? "—"} />
              <Row name="Processed at" value={formatDate(data.processed_at)} />
              <Row name="Decision note" value={data.admin_note ?? "—"} />
            </dl>
          </Card>
        </aside>
      </div>
    </section>
  );
}
