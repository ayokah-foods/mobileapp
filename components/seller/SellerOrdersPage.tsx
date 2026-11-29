"use client";

import axios from "axios";
import Image from "next/image";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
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
  if (order.fulfillment_method === "pickup") {
    if (order.status === "shipped") return "Ready for pickup";
    if (order.status === "delivered") return "Collected";
  }
  return order.status.replaceAll("_", " ");
}

function methodLabel(order: SellerOrder): string {
  if (order.fulfillment_method === "pickup") return "Pickup";
  if (order.fulfillment_method === "seller_self_fulfillment") return "Seller delivery";
  return "Platform delivery or fulfilment unavailable";
}

function money(value: number, currency: string): string {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
}

const buttonClass = "min-h-10 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
const secondaryClass = "min-h-10 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-50";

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
      ? fetchSellerOrders(offset, controller.signal).then(setPage)
      : fetchSellerOrder(selectedId, controller.signal).then(setOrder);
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
      toast.success(order.fulfillment_method === "pickup" ? "Pickup confirmed." : "Delivery confirmed.");
    } catch (requestError) {
      toast.error(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6">
      <header>
        {selectedId !== null && (
          <button type="button" onClick={() => navigate(null)} className="mb-3 text-sm font-semibold text-primary">
            ← Back to orders
          </button>
        )}
        <h1 className="mt-1 font-heading text-2xl font-bold text-foreground sm:text-3xl">
          {selectedId === null ? "Your orders" : "Order details"}
        </h1>
      </header>

      {loading && <p className="text-sm text-muted">Loading orders…</p>}
      {error && !loading && (
        <div role="alert" className="rounded-xl border border-border p-4 text-sm">
          <p>{error}</p>
          <button type="button" className="mt-3 font-semibold text-primary" onClick={() => {
            setError(null);
            setLoading(true);
            setReload((value) => value + 1);
          }}>Try again</button>
        </div>
      )}
      {!loading && !error && selectedId === null && page && (
        <section aria-label="Orders" className="space-y-3">
          {page.items.length === 0 && <p className="rounded-xl border border-border p-6 text-sm text-muted">You have no orders yet.</p>}
          {page.items.map((item) => (
            <button type="button" key={item.id} onClick={() => navigate(item.id)}
              className="flex w-full flex-col gap-2 rounded-2xl border border-border bg-background p-4 text-left hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between">
              <span>
                <span className="block font-semibold text-foreground">{item.reference}</span>
                <span className="mt-1 block text-sm text-muted">{item.items.map((line) => `${line.title} × ${line.quantity}`).join(", ")}</span>
                <span className="mt-1 block text-xs text-muted">{new Date(item.created_at).toLocaleString()} · {methodLabel(item)}</span>
              </span>
              <span className="text-sm font-semibold capitalize text-primary">{statusLabel(item)} →</span>
            </button>
          ))}
          <div className="flex items-center justify-between gap-3">
            <button type="button" disabled={offset === 0} className={secondaryClass} onClick={() => { setLoading(true); setOffset(Math.max(0, offset - 20)); }}>Previous</button>
            <span className="text-sm text-muted">{page.total} order(s)</span>
            <button type="button" disabled={offset + page.limit >= page.total} className={secondaryClass} onClick={() => { setLoading(true); setOffset(offset + page.limit); }}>Next</button>
          </div>
        </section>
      )}
      {!loading && !error && selectedId !== null && order && (
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <section className="space-y-4 rounded-2xl border border-border bg-background p-4 sm:p-6">
            <div className="flex flex-wrap justify-between gap-2">
              <div><h2 className="font-semibold">{order.reference}</h2><p className="text-sm text-muted">{new Date(order.created_at).toLocaleString()}</p></div>
              <p className="font-semibold capitalize text-primary">{statusLabel(order)}</p>
            </div>
            <h3 className="font-semibold">Items</h3>
            {order.items.map((item) => (
              <div key={item.id} className="flex gap-3 border-t border-border pt-4">
                {item.image_url && <Image src={item.image_url} alt="" width={64} height={64} unoptimized className="h-16 w-16 rounded-lg object-cover" />}
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold">{item.title} × {item.quantity}</p>
                  {item.sku && <p className="text-muted">SKU: {item.sku}</p>}
                  {item.selected_attributes && Object.entries(item.selected_attributes).map(([key, value]) => (
                    <p className="text-muted" key={key}>{key}: {typeof value === "object" ? JSON.stringify(value) : String(value)}</p>
                  ))}
                  <p className="mt-1 text-muted">{money(item.unit_price, order.currency)} each · {money(item.total_price, order.currency)} total</p>
                </div>
              </div>
            ))}
            {order.shipping_fee !== null && <p className="border-t border-border pt-4 text-sm">Shipping fee: <strong>{money(order.shipping_fee, order.currency)}</strong></p>}
          </section>
          <div className="space-y-4">
            <section className="space-y-2 rounded-2xl border border-border bg-background p-4 sm:p-6">
              <h2 className="font-semibold">Customer &amp; fulfilment</h2>
              <p className="text-sm font-semibold">{methodLabel(order)}</p>
              <p className="text-sm">{order.customer_name || "Name unavailable"}</p>
              <p className="text-sm">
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
              <p className="text-sm text-muted">
                {Object.values(order.shipping_address).filter(Boolean).join(", ") ||
                  (order.fulfillment_method === "pickup" ? "No delivery address required for pickup." : "Address unavailable")}
              </p>
            </section>
            {order.can_update && (
              <section className="space-y-3 rounded-2xl border border-border bg-background p-4 sm:p-6">
                <h2 className="font-semibold">Update fulfilment</h2>
                {order.status === "processing" && (
                  <button type="button" disabled={busy} className={buttonClass} onClick={() => void markShipped()}>
                    {order.fulfillment_method === "pickup" ? "Mark ready for pickup" : "Mark shipped"}
                  </button>
                )}
                {order.status === "shipped" && (
                  <>
                    <p className="text-sm text-muted">Send a code to the customer’s checkout email. Enter it only after they receive the order.</p>
                    <button type="button" disabled={busy} className={secondaryClass} onClick={() => void requestCode()}>
                      {codeRequested ? "Send another code" : "Send confirmation code"}
                    </button>
                    <form onSubmit={(event) => void confirmDelivery(event)} className="space-y-3">
                      <label className="block text-sm font-medium" htmlFor="delivery-code">Customer confirmation code</label>
                      <input id="delivery-code" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className="w-full rounded-xl border border-border bg-background px-3 py-2" />
                      <button type="submit" disabled={busy} className={buttonClass}>
                        {order.fulfillment_method === "pickup" ? "Confirm collected" : "Confirm delivered"}
                      </button>
                    </form>
                  </>
                )}
              </section>
            )}
            {!order.can_update && order.fulfillment_method === "unavailable" && (
              <p className="text-sm text-muted">Shipping updates are unavailable for platform delivery or orders without a fulfilment record.</p>
            )}
            {!order.can_update && order.fulfillment_method !== "unavailable" && (order.status === "processing" || order.status === "shipped" || order.status === "mixed") && (
              <p className="text-sm text-muted">Shipping updates are unavailable for this order. Contact support if you need help.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
