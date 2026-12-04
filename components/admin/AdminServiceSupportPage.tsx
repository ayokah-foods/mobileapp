"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";
import toast from "react-hot-toast";
import { StatusPill } from "@/components/admin/StatusPill";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import {
  fetchAdminServiceBookings,
  fetchAdminServiceConversation,
  fetchAdminServiceConversations,
  fetchAdminServiceQuotes,
  fetchAdminServiceRecoveries,
  retryAdminServiceRecovery,
  updateAdminServiceConversation,
  type AdminServiceBooking,
  type AdminServiceConversation,
  type AdminServiceConversationDetail,
  type AdminServiceQuote,
  type AdminServiceRecovery,
  type ServiceSupportParams,
} from "@/services/adminServiceSupport";

const PAGE_SIZES = [10, 25, 50];
const BOOKING_STATUSES = [
  "pending",
  "approved",
  "declined",
  "paid",
  "completed",
  "cancelled",
  "refunded",
];
const QUOTE_STATUSES = ["offered", "accepted", "declined", "superseded"];
const CONVERSATION_STATUSES = ["open", "closed", "expired"];
const RECOVERY_STATUSES = ["pending", "delivered", "expired"];

interface ListFilters {
  page: number;
  pageSize: number;
  searchInput: string;
  search: string;
  status: string;
  setSearchInput: (value: string) => void;
  setStatus: (value: string) => void;
  setPage: (value: number) => void;
  setPageSize: (value: number) => void;
  params: ServiceSupportParams;
}

function useListFilters(status: string[]): ListFilters {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [searchInput, setSearchInputState] = useState("");
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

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
    status: selectedStatus,
    setSearchInput: setSearchInputState,
    setStatus: (value) => {
      setSelectedStatus(value);
      setPage(1);
    },
    setPage,
    setPageSize: (value) => {
      setPageSize(value);
      setPage(1);
    },
    params: {
      limit: pageSize,
      offset: (page - 1) * pageSize,
      search: search || undefined,
      status: status.includes(selectedStatus) ? selectedStatus || undefined : undefined,
    },
  };
}

function SupportListFrame<T>({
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
  total,
  isLoading,
  isError,
  refetch,
  onRowClick,
  emptyMessage,
  children,
}: {
  title: string;
  description: string;
  searchLabel: string;
  searchPlaceholder: string;
  statusLabel: string;
  statuses: string[];
  filters: ListFilters;
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  total: number;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  onRowClick?: (row: T) => void;
  emptyMessage: string;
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
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_10rem]">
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
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={getRowKey}
        onRowClick={onRowClick}
        isLoading={isLoading}
        error={isError ? `Could not load ${title.toLowerCase()}.` : null}
        onRetry={isError ? refetch : undefined}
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

function DetailCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border p-5">
      <h3 className="font-heading text-lg font-semibold">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function DetailRows({
  rows,
}: {
  rows: [string, ReactNode][];
}) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-medium text-muted">{label}</dt>
          <dd className="mt-1 break-words text-sm">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function BookingsPage() {
  const filters = useListFilters(BOOKING_STATUSES);
  const [selected, setSelected] = useState<AdminServiceBooking | null>(null);
  const query = useQuery({
    queryKey: ["admin-service-bookings", filters.page, filters.pageSize, filters.search, filters.status],
    queryFn: () => fetchAdminServiceBookings(filters.params),
    placeholderData: (previous) => previous,
  });
  const columns: DataTableColumn<AdminServiceBooking>[] = [
    {
      key: "service",
      header: "Service & date",
      primary: true,
      cell: (row) => (
        <div>
          <p className="font-semibold">{row.listing_title}</p>
          <p className="text-xs text-muted">{formatDate(row.scheduled_at)}</p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row) => <span>{row.customer_name} · {row.customer_email}</span>,
    },
    {
      key: "seller",
      header: "Seller / shop",
      cell: (row) => <span>{row.shop_name ?? row.seller_name ?? "—"}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      cell: (row) => formatMoney(row.amount, row.currency),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusPill status={row.status} />,
    },
  ];

  return (
    <SupportListFrame
      title="Service bookings"
      description="Review service appointments, customer details, payment and completion status."
      searchLabel="Search service bookings"
      searchPlaceholder="Search service, shop or customer"
      statusLabel="Booking status"
      statuses={BOOKING_STATUSES}
      filters={filters}
      rows={query.data?.items ?? []}
      columns={columns}
      getRowKey={(row) => row.id}
      total={query.data?.total ?? 0}
      isLoading={query.isFetching}
      isError={Boolean(query.error)}
      refetch={() => void query.refetch()}
      onRowClick={setSelected}
      emptyMessage="No service bookings found."
    >
      {selected ? (
        <DetailCard title={`Booking ${selected.id.slice(0, 8)}`}>
          <DetailRows
            rows={[
              ["Service", selected.listing_title],
              ["Customer", `${selected.customer_name} · ${selected.customer_email}`],
              ["Phone", selected.customer_phone],
              ["Seller / shop", selected.shop_name ?? selected.seller_name],
              ["Scheduled", formatDate(selected.scheduled_at)],
              ["Expected delivery", formatDate(selected.expected_delivery_at)],
              ["Amount", formatMoney(selected.amount, selected.currency)],
              ["Order", selected.order_reference ?? (selected.order_id ? `#${selected.order_id}` : null)],
              ["Order status", selected.order_status],
              ["Booking note", selected.note],
              ["Conversation", selected.conversation_id],
            ]}
          />
        </DetailCard>
      ) : null}
    </SupportListFrame>
  );
}

function QuotesPage() {
  const filters = useListFilters(QUOTE_STATUSES);
  const [selected, setSelected] = useState<AdminServiceQuote | null>(null);
  const query = useQuery({
    queryKey: ["admin-service-quotes", filters.page, filters.pageSize, filters.search, filters.status],
    queryFn: () => fetchAdminServiceQuotes(filters.params),
    placeholderData: (previous) => previous,
  });
  const columns: DataTableColumn<AdminServiceQuote>[] = [
    {
      key: "service",
      header: "Service",
      primary: true,
      cell: (row) => (
        <div>
          <p className="font-semibold">{row.listing_title}</p>
          <p className="text-xs text-muted">{formatDate(row.created_at)}</p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row) => <span>{row.customer_name} · {row.customer_email}</span>,
    },
    {
      key: "seller",
      header: "Seller / shop",
      cell: (row) => <span>{row.shop_name ?? row.seller_name ?? "—"}</span>,
    },
    {
      key: "amount",
      header: "Quote",
      cell: (row) => formatMoney(row.amount, row.currency),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusPill status={row.status} />,
    },
  ];

  return (
    <SupportListFrame
      title="Service quotes"
      description="Track seller quotes and customer decisions across service conversations."
      searchLabel="Search service quotes"
      searchPlaceholder="Search service, shop or customer"
      statusLabel="Quote status"
      statuses={QUOTE_STATUSES}
      filters={filters}
      rows={query.data?.items ?? []}
      columns={columns}
      getRowKey={(row) => row.id}
      total={query.data?.total ?? 0}
      isLoading={query.isFetching}
      isError={Boolean(query.error)}
      refetch={() => void query.refetch()}
      onRowClick={setSelected}
      emptyMessage="No service quotes found."
    >
      {selected ? (
        <DetailCard title={`Quote ${selected.id.slice(0, 8)}`}>
          <DetailRows
            rows={[
              ["Service", selected.listing_title],
              ["Customer", `${selected.customer_name} · ${selected.customer_email}`],
              ["Phone", selected.customer_phone],
              ["Seller / shop", selected.shop_name ?? selected.seller_name],
              ["Amount", formatMoney(selected.amount, selected.currency)],
              ["Status", <StatusPill status={selected.status} key={selected.status} />],
              ["Created", formatDate(selected.created_at)],
              ["Responded", formatDate(selected.responded_at)],
              ["Quote note", selected.note],
              ["Conversation", selected.conversation_id],
            ]}
          />
        </DetailCard>
      ) : null}
    </SupportListFrame>
  );
}

function ConversationDetail({
  conversation,
}: {
  conversation: AdminServiceConversation;
}) {
  const queryClient = useQueryClient();
  const detail = useQuery({
    queryKey: ["admin-service-conversation", conversation.id],
    queryFn: () => fetchAdminServiceConversation(conversation.id),
  });
  const statusMutation = useMutation({
    mutationFn: (isClosed: boolean) =>
      updateAdminServiceConversation(conversation.id, isClosed),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-service-conversations"] });
      await queryClient.setQueryData(
        ["admin-service-conversation", conversation.id],
        data,
      );
      toast.success(data.status === "closed" ? "Conversation closed." : "Conversation reopened.");
    },
    onError: (error) => {
      console.error("Could not update service conversation status.", error);
      toast.error("Could not update the conversation status.");
    },
  });
  const item: AdminServiceConversationDetail | undefined = detail.data;

  return (
    <DetailCard title={`Conversation · ${conversation.listing_title}`}>
      {detail.isLoading ? (
        <p className="text-sm text-muted">Loading messages…</p>
      ) : detail.error || !item ? (
        <p role="alert" className="text-sm">Could not load this conversation.</p>
      ) : (
        <div className="space-y-5">
          <DetailRows
            rows={[
              ["Customer", `${item.customer_name} · ${item.customer_email}`],
              ["Phone", item.customer_phone],
              ["Seller / shop", item.shop_name ?? item.seller_name],
              ["Status", <StatusPill status={item.status} key={item.status} />],
              ["Created", formatDate(item.created_at)],
              ["Last updated", formatDate(item.updated_at)],
            ]}
          />
          <div className="flex flex-wrap gap-2">
            {item.status !== "expired" ? (
              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate(item.status !== "closed")}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {item.status === "closed" ? "Reopen conversation" : "Close conversation"}
              </button>
            ) : (
              <p className="text-sm text-muted">Expired conversations cannot be reopened.</p>
            )}
          </div>
          <ol className="max-h-[32rem] space-y-3 overflow-y-auto rounded-xl bg-surface p-3">
            {item.messages.map((message) => (
              <li key={message.id} className="rounded-lg border border-border bg-background p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span className="font-semibold capitalize">
                    {message.sender}{message.kind !== "text" ? ` · ${message.kind.replaceAll("_", " ")}` : ""}
                  </span>
                  <time dateTime={message.created_at}>{formatDate(message.created_at)}</time>
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm">{message.body}</p>
                {message.attachment_filename ? (
                  <p className="mt-2 text-xs text-muted">
                    Attachment: {message.attachment_filename}
                    {message.attachment_size ? ` · ${Math.ceil(message.attachment_size / 1024)} KB` : ""}
                  </p>
                ) : null}
              </li>
            ))}
            {item.messages.length === 0 ? (
              <li className="text-sm text-muted">No messages in this conversation.</li>
            ) : null}
          </ol>
        </div>
      )}
    </DetailCard>
  );
}

function ConversationsPage() {
  const filters = useListFilters(CONVERSATION_STATUSES);
  const [selected, setSelected] = useState<AdminServiceConversation | null>(null);
  const query = useQuery({
    queryKey: ["admin-service-conversations", filters.page, filters.pageSize, filters.search, filters.status],
    queryFn: () => fetchAdminServiceConversations(filters.params),
    placeholderData: (previous) => previous,
  });
  const columns: DataTableColumn<AdminServiceConversation>[] = [
    {
      key: "service",
      header: "Service & last message",
      primary: true,
      cell: (row) => (
        <div>
          <p className="font-semibold">{row.listing_title}</p>
          <p className="max-w-sm truncate text-xs text-muted">{row.last_message ?? "No messages"}</p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row) => <span>{row.customer_name} · {row.customer_email}</span>,
    },
    {
      key: "seller",
      header: "Seller / shop",
      cell: (row) => <span>{row.shop_name ?? row.seller_name ?? "—"}</span>,
    },
    {
      key: "updated",
      header: "Updated",
      cell: (row) => formatDate(row.updated_at),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusPill status={row.status} />,
    },
  ];

  return (
    <SupportListFrame
      title="Service conversations"
      description="Review customer and seller messages, then safely close or reopen active conversations."
      searchLabel="Search service conversations"
      searchPlaceholder="Search service, shop or customer"
      statusLabel="Conversation status"
      statuses={CONVERSATION_STATUSES}
      filters={filters}
      rows={query.data?.items ?? []}
      columns={columns}
      getRowKey={(row) => row.id}
      total={query.data?.total ?? 0}
      isLoading={query.isFetching}
      isError={Boolean(query.error)}
      refetch={() => void query.refetch()}
      onRowClick={setSelected}
      emptyMessage="No service conversations found."
    >
      {selected ? <ConversationDetail conversation={selected} /> : null}
    </SupportListFrame>
  );
}

function RecoveryPage() {
  const filters = useListFilters(RECOVERY_STATUSES);
  const queryClient = useQueryClient();
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["admin-service-recoveries", filters.page, filters.pageSize, filters.search, filters.status],
    queryFn: () => fetchAdminServiceRecoveries(filters.params),
    placeholderData: (previous) => previous,
  });
  const retryMutation = useMutation({
    mutationFn: retryAdminServiceRecovery,
    onSuccess: async (row) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-service-recoveries"] });
      toast.success(`Recovery email queued for ${row.customer_email}.`);
    },
    onError: (error) => {
      console.error("Could not retry service chat recovery email.", error);
      toast.error("Could not retry this recovery email. It may have expired or already been delivered.");
    },
    onSettled: () => setRetryingId(null),
  });
  const columns: DataTableColumn<AdminServiceRecovery>[] = [
    {
      key: "customer",
      header: "Customer",
      primary: true,
      cell: (row) => (
        <div>
          <p className="font-semibold">{row.customer_name}</p>
          <p className="text-xs text-muted">{row.customer_email}</p>
        </div>
      ),
    },
    { key: "service", header: "Service", cell: (row) => row.listing_title },
    { key: "shop", header: "Shop", cell: (row) => row.shop_name ?? "—" },
    { key: "requested", header: "Requested", cell: (row) => formatDate(row.requested_at) },
    {
      key: "delivery",
      header: "Email delivery",
      cell: (row) => (
        <div className="space-y-1">
          <StatusPill status={row.status} />
          <p className="text-xs text-muted">
            {row.delivered_at
              ? formatDate(row.delivered_at)
              : `${row.delivery_attempts} delivery attempts`}
          </p>
        </div>
      ),
    },
    {
      key: "retry",
      header: "Action",
      cell: (row) =>
        row.retryable ? (
          <button
            type="button"
            disabled={retryMutation.isPending}
            onClick={() => {
              setRetryingId(row.conversation_id);
              retryMutation.mutate(row.conversation_id);
            }}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-surface disabled:opacity-50"
          >
            {retryingId === row.conversation_id ? "Queueing…" : "Retry email"}
          </button>
        ) : (
          <span className="text-xs text-muted">Not available</span>
        ),
    },
  ];

  return (
    <SupportListFrame
      title="Service chat recovery"
      description="Monitor recovery email delivery. Retries are available only for pending, unexpired challenges."
      searchLabel="Search recovery requests"
      searchPlaceholder="Search customer or service"
      statusLabel="Recovery status"
      statuses={RECOVERY_STATUSES}
      filters={filters}
      rows={query.data?.items ?? []}
      columns={columns}
      getRowKey={(row) => row.conversation_id}
      total={query.data?.total ?? 0}
      isLoading={query.isFetching}
      isError={Boolean(query.error)}
      refetch={() => void query.refetch()}
      emptyMessage="No recovery requests found."
    />
  );
}

export default function AdminServiceSupportPage({
  section,
}: {
  section: "bookings" | "quotes" | "conversations" | "recovery";
}) {
  if (section === "bookings") return <BookingsPage />;
  if (section === "quotes") return <QuotesPage />;
  if (section === "conversations") return <ConversationsPage />;
  return <RecoveryPage />;
}
