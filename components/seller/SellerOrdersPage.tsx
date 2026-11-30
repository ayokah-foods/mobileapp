"use client";

import axios from "axios";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Package,
  ShoppingBasket,
  Truck,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import SellerOrderStats from "@/components/seller/SellerOrderStats";
import {
  fetchSellerOrder,
  fetchSellerOrders,
  sendOrderConfirmationCode,
  updateOrderShippingStatus,
  type SellerOrder,
  type SellerOrderPage,
} from "@/services/sellerOrders";

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && typeof error.response?.data?.detail === "string") {
    return error.response.data.detail;
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function statusLabel(order: SellerOrder): string {
  if (order.fulfillment_method === "service" && order.status === "delivered") return "Completed";
  if (order.fulfillment_method === "pickup") {
    if (order.status === "shipped") return "Ready for pickup";
    if (order.status === "delivered") return "Collected";
  }
  return order.status.replaceAll("_", " ");
}

function methodLabel(order: SellerOrder): string {
  if (order.fulfillment_method === "service") return "Service booking";
  if (order.fulfillment_method === "pickup") return "Pickup";
  if (order.fulfillment_method === "seller_self_fulfillment") return "Seller delivery";
  return "Platform delivery or fulfilment unavailable";
}

function money(value: number, currency: string): string {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function OrderStatus({ order }: { order: SellerOrder }) {
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold capitalize text-primary">
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {statusLabel(order)}
    </span>
  );
}

const buttonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryClass = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

export default function SellerOrdersPage() {
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<SellerOrderPage | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [order, setOrder] = useState<SellerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [codeRequested, setCodeRequested] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const request = selectedId === null
      ? fetchSellerOrders(offset, controller.signal).then((result) => {
        if (!controller.signal.aborted) setPage(result);
      })
      : fetchSellerOrder(selectedId, controller.signal).then((result) => {
        if (!controller.signal.aborted) setOrder(result);
      });
    void request.catch((requestError: unknown) => {
      if (!controller.signal.aborted) setError(errorMessage(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [offset, selectedId, reload]);

  function navigate(id: number | null) {
    setLoading(true);
    setError(null);
    setOrder(null);
    setCode("");
    setCodeRequested(false);
    setSelectedId(id);
  }

  async function markShipped() {
    if (!order) return;
    setBusy(true);
    try {
      setOrder(await updateOrderShippingStatus(order.id, "shipped"));
      toast.success(order.fulfillment_method === "pickup" ? "Marked ready for pickup." : "Marked as shipped.");
    } catch (requestError) {
      toast.error(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function requestCode() {
    if (!order) return;
    setBusy(true);
    try {
      await sendOrderConfirmationCode(order.id);
      setCodeRequested(true);
      toast.success("Confirmation code sent to the customer’s checkout email.");
    } catch (requestError) {
      toast.error(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelivery(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setBusy(true);
    try {
      setOrder(await updateOrderShippingStatus(order.id, "delivered", code));
      setCode("");
      toast.success(order.fulfillment_method === "service" ? "Service marked as completed." : order.fulfillment_method === "pickup" ? "Pickup confirmed." : "Delivery confirmed.");
    } catch (requestError) {
      toast.error(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6">

      {selectedId === null && <SellerOrderStats mode="orders" />}

      {loading && (
        <div role="status" className="rounded-2xl border border-border bg-background p-6 text-sm text-muted">
          Loading {selectedId === null ? "orders" : "order details"}…
        </div>
      )}
      {error && !loading && (
        <div role="alert" className="rounded-2xl border border-tertiary/30 bg-tertiary/5 p-5 text-sm">
          <p className="text-foreground">{error}</p>
          <button type="button" className="mt-3 font-semibold text-primary hover:underline" onClick={() => {
            setError(null);
            setLoading(true);
            setReload((value) => value + 1);
          }}>Try again</button>
        </div>
      )}
      {!loading && !error && selectedId === null && page && (
        <section aria-label="Orders" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">Order history</h2>
              <p className="mt-1 text-sm text-muted">Select an order to see its details and fulfilment options.</p>
            </div>
            <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-muted">
              {page.total} {page.total === 1 ? "order" : "orders"}
            </span>
          </div>

          {page.items.length === 0 ? (
            <div className="rounded-2xl border border-border bg-background px-6 py-12 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ShoppingBasket size={24} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-heading text-lg font-bold text-foreground">
                {page.total === 0 ? "No orders yet" : "No orders on this page"}
              </h3>
              <p className="mt-1 text-sm text-muted">
                {page.total === 0 ? "Your customer orders will appear here." : "Use the previous button to see your orders."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {page.items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className="group w-full rounded-2xl border border-border bg-background p-4 text-left shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5"
                >
                  <span className="flex flex-wrap items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-muted">Order</span>
                      <span className="mt-1 block wrap-break-words font-heading text-base font-bold text-foreground">{item.reference}</span>
                    </span>
                    <OrderStatus order={item} />
                  </span>
                  <span className="mt-4 flex items-start gap-3 border-t border-border pt-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-primary">
                      <Package size={20} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block wrap-break-words text-sm font-medium leading-6 text-foreground">
                        {item.items.map((line) => `${line.title} × ${line.quantity}`).join(", ")}
                      </span>
                      <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1"><CalendarDays size={14} aria-hidden="true" /> {formatDate(item.created_at)}</span>
                        <span className="inline-flex items-center gap-1"><Truck size={14} aria-hidden="true" /> {methodLabel(item)}</span>
                      </span>
                    </span>
                    <span className="hidden items-center gap-1 self-center text-sm font-semibold text-primary group-hover:underline sm:inline-flex">
                      View details <ArrowRight size={16} aria-hidden="true" />
                    </span>
                    <ChevronRight size={18} className="mt-1 shrink-0 text-muted sm:hidden" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          )}
          {(page.total > 0 || offset > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button type="button" disabled={offset === 0} className={secondaryClass} onClick={() => { setLoading(true); setOffset(Math.max(0, offset - page.limit)); }}>
                <ChevronLeft size={16} aria-hidden="true" /> Previous
              </button>
              <span className="text-sm text-muted">
                {page.items.length > 0
                  ? `Orders ${page.offset + 1}–${Math.min(page.offset + page.items.length, page.total)} of ${page.total}`
                  : `No orders on this page · ${page.total} total`}
              </span>
              <button type="button" disabled={offset + page.limit >= page.total} className={secondaryClass} onClick={() => { setLoading(true); setOffset(offset + page.limit); }}>
                Next <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      )}
      {selectedId !== null && (
        <button
          type="button"
          onClick={() => navigate(null)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-sm font-semibold text-foreground hover:bg-surface"
        >
          <ChevronLeft size={18} aria-hidden="true" /> All orders
        </button>
      )}

      {!loading && !error && selectedId !== null && order && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
          <section className="min-w-0 rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Order reference</p>
                <h2 className="mt-1 wrap-break-words font-heading text-lg font-bold text-foreground">{order.reference}</h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted"><CalendarDays size={14} aria-hidden="true" /> {formatDate(order.created_at)}</p>
              </div>
              <OrderStatus order={order} />
            </div>
            <div className="flex items-center justify-between gap-3 pt-5">
              <h3 className="font-heading font-bold text-foreground">Order items</h3>
              <span className="text-xs text-muted">{order.items.length} {order.items.length === 1 ? "item" : "items"}</span>
            </div>
            <div className="mt-4 divide-y divide-border">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3 py-4 first:pt-0">
                  <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface text-muted">
                    {item.image_url ? (
                      <Image src={item.image_url} alt="" width={64} height={64} unoptimized className="size-full object-cover" />
                    ) : <Package size={22} aria-hidden="true" />}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="wrap-break-words font-semibold text-foreground">{item.title} × {item.quantity}</p>
                    {item.sku && <p className="mt-1 text-xs text-muted">SKU: {item.sku}</p>}
                    {item.selected_attributes && Object.entries(item.selected_attributes).map(([key, value]) => (
                      <p className="mt-1 wrap-break-words text-xs text-muted" key={key}>{key}: {typeof value === "object" ? JSON.stringify(value) : String(value)}</p>
                    ))}
                    <p className="mt-2 text-xs text-muted">{money(item.unit_price, order.currency)} each · <span className="font-semibold text-foreground">{money(item.total_price, order.currency)} total</span></p>
                  </div>
                </div>
              ))}
            </div>
            {order.shipping_fee !== null && (
              <div className="flex justify-between gap-3 border-t border-border pt-4 text-sm">
                <span className="text-muted">Shipping fee</span>
                <strong className="text-foreground">{money(order.shipping_fee, order.currency)}</strong>
              </div>
            )}
          </section>
          <div className="space-y-4">
            <section className="rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5">
              <h2 className="font-heading font-bold text-foreground">Customer &amp; fulfilment</h2>
              <div className="mt-4 flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Truck size={17} aria-hidden="true" /></span>
                <div className="min-w-0 text-sm">
                  <p className="text-xs text-muted">Fulfilment method</p>
                  <p className="mt-1 font-medium text-foreground">{methodLabel(order)}</p>
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-muted"><UserRound size={17} aria-hidden="true" /></span>
                <div className="min-w-0 text-sm">
                  <p className="text-xs text-muted">Customer</p>
                  <p className="mt-1 wrap-break-words font-medium text-foreground">{order.customer_name || "Name unavailable"}</p>
                  <p className="mt-1 wrap-break-words text-muted">
                    {order.customer_phone && /\d/.test(order.customer_phone) ? (
                      <a
                        href={`tel:${order.customer_phone.replace(/[^\d+]/g, "")}`}
                        className="text-primary underline underline-offset-2"
                      >
                        {order.customer_phone}
                      </a>
                    ) : (
                      order.customer_phone || "Phone unavailable"
                    )}
                  </p>
                  {order.customer_email && (
                    <p className="mt-1 wrap-break-words">
                      <a href={`mailto:${order.customer_email}`} className="text-primary underline underline-offset-2">{order.customer_email}</a>
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-muted"><MapPin size={17} aria-hidden="true" /></span>
                <div className="min-w-0 text-sm">
                  <p className="text-xs text-muted">Address</p>
                  <p className="mt-1 wrap-break-words leading-6 text-foreground">
                    {Object.values(order.shipping_address).filter(Boolean).join(", ") ||
                      (order.fulfillment_method === "pickup" ? "No delivery address required for pickup." : "Address unavailable")}
                  </p>
                </div>
              </div>
            </section>
            {order.can_update && (
              <section className="space-y-3 rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5">
                <h2 className="font-heading font-bold text-foreground">{order.fulfillment_method === "service" ? "Complete service" : "Update fulfilment"}</h2>
                {order.status === "processing" && order.fulfillment_method !== "service" && (
                  <>
                    <p className="text-sm leading-6 text-muted">
                      {order.fulfillment_method === "pickup" ? "Mark the order as ready for customer collection." : "Update the order when it is on its way to the customer."}
                    </p>
                    <button type="button" disabled={busy} className={`${buttonClass} w-full`} onClick={() => void markShipped()}>
                      {order.fulfillment_method === "pickup" ? "Mark ready for pickup" : "Mark shipped"}
                    </button>
                  </>
                )}
                {(order.status === "shipped" || order.fulfillment_method === "service") && (
                  <>
                    <p className="text-sm leading-6 text-muted">
                      {order.fulfillment_method === "service"
                        ? "Send a code to the customer’s email. Enter it once the service is done; you can complete the job before the expected delivery date."
                        : "Send a code to the customer’s checkout email. Enter it only after they receive the order."}
                    </p>
                    <button type="button" disabled={busy} className={`${secondaryClass} w-full`} onClick={() => void requestCode()}>
                      {codeRequested ? "Send another code" : "Send confirmation code"}
                    </button>
                    <form onSubmit={(event) => void confirmDelivery(event)} className="space-y-3">
                      <label className="block text-sm font-medium text-foreground" htmlFor="delivery-code">Customer confirmation code</label>
                      <input id="delivery-code" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
                      <button type="submit" disabled={busy} className={`${buttonClass} w-full`}>
                        {order.fulfillment_method === "service" ? "Mark service completed" : order.fulfillment_method === "pickup" ? "Confirm collected" : "Confirm delivered"}
                      </button>
                    </form>
                  </>
                )}
              </section>
            )}
            {!order.can_update && order.fulfillment_method === "unavailable" && (
              <p className="rounded-2xl border border-border bg-surface p-4 text-sm leading-6 text-muted">Shipping updates are unavailable for platform delivery or orders without a fulfilment record.</p>
            )}
            {!order.can_update && order.fulfillment_method !== "unavailable" && (order.status === "processing" || order.status === "shipped" || order.status === "mixed") && (
              <p className="rounded-2xl border border-border bg-surface p-4 text-sm leading-6 text-muted">Shipping updates are unavailable for this order. Contact support if you need help.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
