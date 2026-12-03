"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { SellerFilterChip } from "@/components/admin/AdminPeopleParts";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/OrderStatusBadge";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  fetchAdminOrders,
  type AdminOrderRow,
  type OrderStatus,
  type PaymentStatus,
} from "@/services/adminOrders";

const PAGE_SIZES = [10, 25, 50];
const DAY_MS = 86_400_000;

export const formatMoney = (value: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);

export const formatDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";

/** A short, plain-language pointer to what the admin may need to do. */
export function nextStep(order: AdminOrderRow): string | null {
  const ageDays = (Date.now() - new Date(order.created_at).getTime()) / DAY_MS;
  if (order.status === "disputed") return "Review the dispute";
  if (order.payment_status === "failed") return "Payment failed";
  if (order.status === "cancelled" && order.payment_status === "paid")
    return "Cancelled but still paid: check refund";
  if (order.payment_status === "paid" && order.status === "pending")
    return "Paid: mark as processing";
  if (order.payment_status === "pending" && ageDays > 1)
    return "Awaiting payment for over a day";
  if (order.status === "processing" && ageDays > 3)
    return "Processing for over 3 days: chase seller";
  if (order.status === "shipped" && ageDays > 7)
    return "Shipped over a week ago: confirm delivery";
  return null;
}

export const orderColumns: DataTableColumn<AdminOrderRow>[] = [
  {
    key: "order",
    header: "Order",
    primary: true,
    cell: (order) => (
      <div>
        <p className="font-semibold">{order.reference}</p>
        <p className="text-xs font-normal text-muted">
          {formatDate(order.created_at)}
          {order.order_type === "service" ? " · Service" : ""}
        </p>
      </div>
    ),
  },
  {
    key: "customer",
    header: "Customer",
    cell: (order) => (
      <div className="min-w-0">
        <p className="truncate font-medium">{order.customer_name ?? "Guest"}</p>
        <p className="truncate text-xs text-muted">
          {order.customer_email ?? "No email"}
        </p>
      </div>
    ),
  },
  {
    key: "items",
    header: "Items",
    cell: (order) => order.item_count,
  },
  {
    key: "total",
    header: "Total",
    cell: (order) => (
      <span className="font-semibold">
        {formatMoney(order.total_amount, order.currency)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Order status",
    cell: (order) => <OrderStatusBadge status={order.status} />,
  },
  {
    key: "payment",
    header: "Payment",
    cell: (order) => (
      <div className="space-y-1">
        <PaymentStatusBadge status={order.payment_status} />
        {order.payment_gateway ? (
          <p className="text-xs capitalize text-muted">{order.payment_gateway}</p>
        ) : null}
      </div>
    ),
  },
  {
    key: "next",
    header: "Needs attention",
    cell: (order) => {
      const step = nextStep(order);
      return step ? (
        <span className="text-xs font-semibold text-stock-low">{step}</span>
      ) : (
        <span className="text-xs text-muted">—</span>
      );
    },
  },
];

export default function AdminOrdersPage({ sellerId }: { sellerId?: number }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [payment, setPayment] = useState<PaymentStatus | "">("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["admin-orders", page, pageSize, search, status, payment, sellerId],
    queryFn: () =>
      fetchAdminOrders({
        limit: pageSize,
        offset: (page - 1) * pageSize,
        search,
        status,
        payment_status: payment,
        seller_id: sellerId,
      }),
    placeholderData: (previous) => previous,
  });

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
      <header>
        <h2 className="font-heading text-2xl font-bold">Orders</h2>
        <p className="text-sm text-muted">
          Every order on the marketplace. Open one to see the full picture and
          update its status.
        </p>
        {sellerId ? (
          <div className="mt-3">
            <SellerFilterChip sellerId={sellerId} clearHref="/admin/orders" />
          </div>
        ) : null}
      </header>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_11rem_9rem]">
        <TextInput
          aria-label="Search orders"
          placeholder="Search reference, email or name"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          leftIcon={<Search className="size-4" />}
        />
        <SelectDropdown
          aria-label="Order status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as OrderStatus | "");
            setPage(1);
          }}
          options={[
            { label: "All statuses", value: "" },
            ...ORDER_STATUSES.map((value) => ({
              label: value[0].toUpperCase() + value.slice(1),
              value,
            })),
          ]}
        />
        <SelectDropdown
          aria-label="Payment status"
          value={payment}
          onChange={(event) => {
            setPayment(event.target.value as PaymentStatus | "");
            setPage(1);
          }}
          options={[
            { label: "All payments", value: "" },
            ...PAYMENT_STATUSES.map((value) => ({
              label: value[0].toUpperCase() + value.slice(1),
              value,
            })),
          ]}
        />
        <SelectDropdown
          aria-label="Orders per page"
          value={String(pageSize)}
          onChange={(event) => {
            setPageSize(Number(event.target.value));
            setPage(1);
          }}
          options={PAGE_SIZES.map((size) => ({
            label: `${size} per page`,
            value: String(size),
          }))}
        />
      </div>

      <DataTable
        caption="Orders"
        columns={orderColumns}
        rows={data?.items ?? []}
        getRowKey={(order) => order.id}
        onRowClick={(order) => router.push(`/admin/orders/${order.id}`)}
        isLoading={isFetching}
        error={error ? "Orders could not be loaded." : null}
        onRetry={() => void refetch()}
        emptyMessage="No orders match these filters."
        pagination={{
          page,
          limit: pageSize,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
      />
    </div>
  );
}
