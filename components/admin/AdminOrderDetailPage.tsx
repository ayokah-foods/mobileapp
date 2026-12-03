"use client";

import { useState } from "react";
import axios from "axios";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Mail, MapPin, Phone } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/OrderStatusBadge";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextArea } from "@/components/common/TextArea";
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  fetchAdminOrder,
  updateAdminOrder,
  type AdminOrderDetail,
  type AdminOrderItem,
  type OrderStatus,
  type PaymentStatus,
} from "@/services/adminOrders";

const label = (value: string) =>
  value.replaceAll("_", " ").replace(/^./, (char) => char.toUpperCase());

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-background p-5">
      <h3 className="font-heading text-lg font-bold">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Row({ name, value }: { name: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
      <dt className="text-muted">{name}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
    </div>
  );
}

function errorText(error: unknown) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string"
    ? detail
    : "The order could not be updated. Please try again.";
}

function UpdatePanel({ order }: { order: AdminOrderDetail }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [payment, setPayment] = useState<PaymentStatus>(order.payment_status);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);

  const statusChanged = status !== order.status;
  const paymentChanged = payment !== order.payment_status;
  const hasCustomerEmail = Boolean(order.customer.email);

  const mutation = useMutation({
    mutationFn: () =>
      updateAdminOrder(order.id, {
        status: statusChanged ? status : undefined,
        payment_status: paymentChanged ? payment : undefined,
        note: note.trim() || undefined,
        notify_customer: notify && hasCustomerEmail,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["admin-order", order.id], updated);
      void queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      setNote("");
      toast.success(
        notify && hasCustomerEmail
          ? "Order updated and the customer has been notified."
          : "Order updated.",
      );
    },
    onError: (error) => toast.error(errorText(error)),
  });

  return (
    <Card title="Update this order">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectDropdown
          label="Order status"
          value={status}
          onChange={(event) => setStatus(event.target.value as OrderStatus)}
          options={ORDER_STATUSES.map((value) => ({
            label: label(value),
            value,
          }))}
        />
        <SelectDropdown
          label="Payment status"
          value={payment}
          onChange={(event) => setPayment(event.target.value as PaymentStatus)}
          options={PAYMENT_STATUSES.map((value) => ({
            label: label(value),
            value,
          }))}
        />
      </div>
      <div className="mt-4 space-y-4">
        <Checkbox
          label="Email the customer about this change"
          description={
            hasCustomerEmail
              ? `Sent to ${order.customer.email}`
              : "No customer email is on file for this order."
          }
          checked={notify && hasCustomerEmail}
          disabled={!hasCustomerEmail}
          onChange={(event) => setNotify(event.target.checked)}
        />
        {notify && hasCustomerEmail ? (
          <TextArea
            label="Personal note (optional)"
            helperText="Shown in the email, e.g. an apology or what happens next."
            maxLength={500}
            showCount
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        ) : null}
        <Button
          type="button"
          loading={mutation.isPending}
          disabled={!statusChanged && !paymentChanged}
          onClick={() => mutation.mutate()}
        >
          Save changes
        </Button>
        {status === "refunded" || payment === "refunded" ? (
          <p className="text-xs text-stock-medium">
            Marking as refunded only records the status. It does not return
            money to the customer; issue the refund with the payment provider.
          </p>
        ) : null}
        {status === "cancelled" ? (
          <p className="text-xs text-stock-medium">
            Cancelling does not restore stock or reverse any seller payout.
          </p>
        ) : null}
      </div>
    </Card>
  );
}

function address(order: AdminOrderDetail) {
  const parts = ["address_line", "city", "state", "postal_code", "country"].map(
    (key) => order.shipping_address[key],
  );
  return parts.filter((part) => typeof part === "string" && part).join(", ");
}

export default function AdminOrderDetailPage({ id }: { id: number }) {
  const { data: order, error, isPending, refetch } = useQuery({
    queryKey: ["admin-order", id],
    queryFn: () => fetchAdminOrder(id),
  });

  const itemColumns: DataTableColumn<AdminOrderItem>[] = order
    ? [
        {
          key: "item",
          header: "Item",
          primary: true,
          cell: (item) => (
            <div className="flex items-center gap-3">
              {item.image_url ? (
                <Image
                  src={item.image_url}
                  alt=""
                  width={44}
                  height={44}
                  className="size-11 rounded-lg object-cover"
                />
              ) : null}
              <div className="min-w-0">
                <p className="font-medium">{item.title}</p>
                <p className="text-xs font-normal text-muted">
                  {[
                    item.sku ? `SKU ${item.sku}` : null,
                    item.shop_name ? `Sold by ${item.shop_name}` : null,
                    ...Object.entries(item.selected_attributes ?? {}).map(
                      ([key, value]) => `${key}: ${String(value)}`,
                    ),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
          ),
        },
        { key: "qty", header: "Qty", cell: (item) => item.quantity },
        {
          key: "price",
          header: "Unit price",
          cell: (item) => formatMoney(item.unit_price, order.currency),
        },
        {
          key: "total",
          header: "Total",
          cell: (item) => (
            <span className="font-semibold">
              {formatMoney(item.total_price, order.currency)}
            </span>
          ),
        },
        {
          key: "status",
          header: "Status",
          cell: (item) => (
            <span className="capitalize">{label(item.status)}</span>
          ),
        },
      ]
    : [];

  if (error) {
    return (
      <div className="p-6" role="alert">
        <p className="text-sm">This order could not be loaded.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 rounded-lg border border-border px-3 py-2 text-sm font-semibold"
        >
          Try again
        </button>
      </div>
    );
  }

  if (isPending || !order) {
    return (
      <div className="space-y-3 p-6" aria-busy="true">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-surface" />
        <div className="h-64 animate-pulse rounded-2xl bg-surface" />
      </div>
    );
  }

  const timeline = [
    ["Placed", order.created_at],
    ["Paid", order.paid_at],
    ["Shipped / ready", order.shipped_at],
    ["Delivered / completed", order.delivered_at],
    ["Last updated", order.updated_at],
  ] as const;

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted"
      >
        <ArrowLeft className="size-4" /> All orders
      </Link>

      <header className="flex flex-wrap items-center gap-3">
        <h2 className="font-heading text-2xl font-bold">{order.reference}</h2>
        <OrderStatusBadge status={order.status} />
        <PaymentStatusBadge status={order.payment_status} />
        <span className="text-sm text-muted">
          {order.order_type === "service" ? "Service booking" : "Product order"}
        </span>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-5">
          <Card title={`Items (${order.item_count})`}>
            <DataTable
              caption="Order items"
              columns={itemColumns}
              rows={order.items}
              getRowKey={(item) => item.id}
            />
          </Card>

          <Card title={order.sellers.length > 1 ? "Sold by" : "Seller"}>
            {order.sellers.length === 0 ? (
              <p className="text-sm text-muted">No seller recorded for this order.</p>
            ) : (
              <ul className="divide-y divide-border">
                {order.sellers.map((seller) => (
                  <li key={seller.shop_id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold">
                        {seller.shop_name}{" "}
                        <span className="text-xs font-normal text-muted">· {label(seller.status)}</span>
                      </p>
                      <p className="text-muted">{seller.owner_name ?? "Unnamed seller"}</p>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                        {seller.owner_email ? <a className="underline" href={`mailto:${seller.owner_email}`}>{seller.owner_email}</a> : null}
                        {seller.phone ? <span>{seller.phone}</span> : null}
                        {seller.location ? <span className="text-muted">{seller.location}</span> : null}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {seller.item_count} item{seller.item_count === 1 ? "" : "s"} ·{" "}
                        {formatMoney(seller.items_total, order.currency)}
                      </p>
                    </div>
                    <Link
                      href={`/admin/people/sellers/${seller.owner_id}`}
                      className="rounded-lg border border-border px-3 py-2 text-sm font-semibold"
                    >
                      View seller
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            <Card title="Customer">
              <p className="font-semibold">{order.customer.name ?? "Guest"}</p>
              <ul className="mt-2 space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <Mail className="size-4 text-muted" />
                  {order.customer.email ? (
                    <a className="underline" href={`mailto:${order.customer.email}`}>
                      {order.customer.email}
                    </a>
                  ) : (
                    "No email"
                  )}
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="size-4 text-muted" />
                  {order.customer.phone ?? "No phone"}
                </li>
                <li className="text-xs text-muted">
                  {order.customer.user_id
                    ? `Registered user #${order.customer.user_id}`
                    : "Guest checkout"}
                </li>
              </ul>
            </Card>

            <Card title="Shipping details">
              <dl>
                <Row name="Shipping fee" value={formatMoney(order.shipping_fee, order.currency)} />
                <Row name="Shipped" value={formatDate(order.shipped_at)} />
                <Row name="Delivered" value={formatDate(order.delivered_at)} />
                <Row
                  name="Method"
                  value={
                    order.fulfillment_method
                      ? label(order.fulfillment_method)
                      : "Not recorded"
                  }
                />
                <Row name="Tracking" value={order.tracking_number ?? "—"} />
              </dl>
              <p className="mt-3 flex items-start gap-2 text-sm">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted" />
                {address(order) || "No address on record"}
              </p>
              {order.shipping_breakdown?.length ? (
                <div className="mt-3 space-y-2 border-t border-border pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Per-seller shipping</p>
                  {order.shipping_breakdown.map((line, index) => (
                    <dl key={index} className="rounded-lg bg-surface p-3 text-xs">
                      {Object.entries(line)
                        .filter(([, value]) => value !== null && typeof value !== "object")
                        .map(([key, value]) => (
                          <div key={key} className="flex justify-between gap-3 py-0.5">
                            <dt className="text-muted">{label(key)}</dt>
                            <dd className="break-words text-right font-medium">{String(value)}</dd>
                          </div>
                        ))}
                    </dl>
                  ))}
                </div>
              ) : null}
              {order.fulfillment_notes ? (
                <p className="mt-3 rounded-lg bg-surface p-3 text-sm">
                  {order.fulfillment_notes}
                </p>
              ) : null}
            </Card>
          </div>

          <Card title="Timeline">
            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {timeline.map(([name, value]) => (
                <li
                  key={name}
                  className={`rounded-xl border p-3 text-sm ${
                    value ? "border-primary/40" : "border-border opacity-60"
                  }`}
                >
                  <p className="text-xs text-muted">{name}</p>
                  <p className="mt-1 font-medium">{formatDate(value)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <UpdatePanel
            key={`${order.status}-${order.payment_status}`}
            order={order}
          />
          <Card title="Payment">
            <dl>
              <Row name="Subtotal" value={formatMoney(order.subtotal, order.currency)} />
              {order.discount_amount > 0 ? (
                <Row
                  name={order.promo_code ? `Discount (${order.promo_code})` : "Discount"}
                  value={`−${formatMoney(order.discount_amount, order.currency)}`}
                />
              ) : null}
              <Row name="Shipping" value={formatMoney(order.shipping_fee, order.currency)} />
              {order.tax_amount > 0 ? (
                <Row name="Tax" value={formatMoney(order.tax_amount, order.currency)} />
              ) : null}
              <div className="mt-2 border-t border-border pt-2">
                <Row
                  name="Total"
                  value={
                    <span className="text-base font-bold">
                      {formatMoney(order.total_amount, order.currency)}
                    </span>
                  }
                />
              </div>
              <Row name="Gateway" value={order.payment_gateway ?? "—"} />
              <Row name="Gateway reference" value={order.payment_gateway_reference ?? "—"} />
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
