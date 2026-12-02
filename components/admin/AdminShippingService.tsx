"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  fetchAdminShipments,
  fetchAdminShippingSettings,
  fetchAdminWalletActivity,
  refundAdminShipment,
  resolveAdminShipment,
  saveAdminShippingSettings,
  type AdminShippingSettings,
  type AdminWalletActivity,
  type SellerShipment,
} from "@/services/sellerShipping";

const money = (amount: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(amount);

function errorText(error: unknown) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : "The request could not be completed.";
}

export default function AdminShippingService() {
  const [settings, setSettings] = useState<AdminShippingSettings>({
    fee_type: "flat",
    fee_value: 0,
    currency: "GBP",
  });
  const [shipments, setShipments] = useState<SellerShipment[]>([]);
  const [walletActivity, setWalletActivity] = useState<AdminWalletActivity>({
    transactions: [],
    topups: [],
  });
  const [filter, setFilter] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [trackingNumbers, setTrackingNumbers] = useState<Record<number, string>>({});
  const [trackingUrls, setTrackingUrls] = useState<Record<number, string>>({});
  const [labelUrls, setLabelUrls] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminShippingSettings(),
      fetchAdminShipments(filter || undefined),
      fetchAdminWalletActivity(),
    ])
      .then(([feeSettings, data, activity]) => {
        if (active) {
          setSettings(feeSettings);
          setShipments(data);
          setWalletActivity(activity);
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(errorText(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  async function saveSettings() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      setSettings(
        await saveAdminShippingSettings({
          fee_type: settings.fee_type,
          fee_value: Number(settings.fee_value),
        }),
      );
      setNotice("Shipping service fee settings saved.");
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setSaving(false);
    }
  }

  async function refund(shipmentId: number) {
    const note = notes[shipmentId]?.trim() ?? "";
    if (note.length < 5) {
      setError("Enter an admin note of at least five characters before crediting a refund.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await refundAdminShipment(shipmentId, note);
      setShipments(await fetchAdminShipments(filter || undefined));
      setWalletActivity(await fetchAdminWalletActivity());
      setNotice("Wallet credit recorded. This does not refund carrier charges.");
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setSaving(false);
    }
  }

  async function resolveBooking(
    shipmentId: number,
    action: "mark_booked" | "release_funds",
  ) {
    const note = notes[shipmentId]?.trim() ?? "";
    if (note.length < 5) {
      setError("Enter a manual-review note of at least five characters.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await resolveAdminShipment(shipmentId, {
        action,
        note,
        tracking_number: trackingNumbers[shipmentId] || undefined,
        tracking_url: trackingUrls[shipmentId] || undefined,
        label_url: labelUrls[shipmentId] || undefined,
      });
      setShipments(await fetchAdminShipments(filter || undefined));
      setWalletActivity(await fetchAdminWalletActivity());
      setNotice(
        action === "mark_booked"
          ? "Shipment marked booked after manual review."
          : "Reserved funds released to the seller wallet.",
      );
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Operations</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Seller shipping service</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted">
          Configure the fee applied to carrier quotes and monitor seller-funded shipment bookings.
        </p>
      </header>
      {error && <p role="alert" className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-3 text-sm text-tertiary">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {loading ? (
        <p role="status" className="text-sm text-muted">Loading shipping operations...</p>
      ) : (
        <>
          <section className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <div>
              <h2 className="font-heading text-xl font-bold">Service fee</h2>
              <p className="mt-1 text-sm text-muted">Applies to new quotes only. Existing quotes retain their fee snapshot.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[12rem_16rem_auto] sm:items-end">
              <label className="space-y-1.5 text-sm font-medium">
                <span>Fee type</span>
                <select
                  value={settings.fee_type}
                  onChange={(event) => setSettings((current) => ({ ...current, fee_type: event.target.value as "flat" | "percentage" }))}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3"
                >
                  <option value="flat">Flat GBP amount</option>
                  <option value="percentage">Percentage of carrier cost</option>
                </select>
              </label>
              <label className="space-y-1.5 text-sm font-medium">
                <span>{settings.fee_type === "flat" ? "Fee (GBP)" : "Fee (%)"}</span>
                <input
                  type="number"
                  min="0"
                  max={settings.fee_type === "percentage" ? "100" : undefined}
                  step="0.01"
                  value={settings.fee_value}
                  onChange={(event) => setSettings((current) => ({ ...current, fee_value: Number(event.target.value) }))}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3"
                />
              </label>
              <button
                type="button"
                onClick={saveSettings}
                disabled={saving}
                className="min-h-11 rounded-xl bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60"
              >
                Save fee
              </button>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-bold">Shipments</h2>
                <p className="mt-1 text-sm text-muted">Carrier cost and Ayokah fee are recorded separately.</p>
              </div>
              <label className="space-y-1.5 text-sm font-medium">
                <span>Status</span>
                <select value={filter} onChange={(event) => setFilter(event.target.value)} className="min-h-10 rounded-xl border border-border bg-surface px-3">
                  <option value="">All shipments</option>
                  <option value="booking">Booking</option>
                  <option value="booked">Booked</option>
                  <option value="booking_failed">Booking failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </label>
            </div>
            {shipments.length === 0 ? (
              <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">No shipments found.</p>
            ) : (
              <div className="space-y-4">
                {shipments.map((shipment) => (
                  <article key={shipment.id} className="space-y-4 rounded-2xl border border-border bg-surface p-5">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">{shipment.reference} · {shipment.shop_name}</h3>
                        <p className="mt-1 text-sm text-muted">{shipment.seller_email} · {shipment.provider} · {shipment.status.replaceAll("_", " ")}</p>
                        {shipment.external_reference && <p className="mt-1 text-sm text-muted">External ref: {shipment.external_reference}</p>}
                        {shipment.tracking_number && <p className="mt-1 text-sm">Tracking: {shipment.tracking_number}</p>}
                        {shipment.failure_reason && <p className="mt-1 text-sm text-tertiary">{shipment.failure_reason}</p>}
                      </div>
                      <div className="text-right text-sm">
                        <p>Carrier: {money(shipment.carrier_cost_gbp)}</p>
                        <p>Service fee: {money(shipment.service_fee_gbp)}</p>
                        <p className="mt-1 font-bold">Seller charge: {money(shipment.total_gbp)}</p>
                      </div>
                    </div>
                    {shipment.status === "booked" && (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <textarea
                          value={notes[shipment.id] ?? ""}
                          onChange={(event) => setNotes((current) => ({ ...current, [shipment.id]: event.target.value }))}
                          placeholder="Reason for manual wallet credit (5–1000 characters)"
                          rows={2}
                          className="min-h-11 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => refund(shipment.id)}
                          className="min-h-11 self-start rounded-xl border border-border px-4 text-sm font-semibold disabled:opacity-60"
                        >
                          Credit wallet
                        </button>
                      </div>
                    )}
                    {shipment.status === "booking" && (
                      <div className="space-y-2 rounded-xl border border-border p-3">
                        <p className="text-sm font-semibold">Resolve pending booking</p>
                        <textarea
                          value={notes[shipment.id] ?? ""}
                          onChange={(event) => setNotes((current) => ({ ...current, [shipment.id]: event.target.value }))}
                          placeholder="Record the evidence or reason for this manual action"
                          rows={2}
                          className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                        />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            value={trackingNumbers[shipment.id] ?? ""}
                            onChange={(event) => setTrackingNumbers((current) => ({ ...current, [shipment.id]: event.target.value }))}
                            placeholder="Tracking number (optional)"
                            className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm"
                          />
                          <input
                            value={trackingUrls[shipment.id] ?? ""}
                            onChange={(event) => setTrackingUrls((current) => ({ ...current, [shipment.id]: event.target.value }))}
                            placeholder="Carrier tracking URL (optional)"
                            className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm"
                          />
                          <input
                            value={labelUrls[shipment.id] ?? ""}
                            onChange={(event) => setLabelUrls((current) => ({ ...current, [shipment.id]: event.target.value }))}
                            placeholder="Carrier label URL (optional)"
                            className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" disabled={saving} onClick={() => resolveBooking(shipment.id, "mark_booked")} className="min-h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
                            Confirm booked
                          </button>
                          <button type="button" disabled={saving} onClick={() => resolveBooking(shipment.id, "release_funds")} className="min-h-10 rounded-xl border border-border px-4 text-sm font-semibold disabled:opacity-60">
                            Release reserved funds
                          </button>
                        </div>
                        <p className="text-xs text-muted">Only release funds after checking whether the carrier created a shipment.</p>
                      </div>
                    )}
                    {shipment.tracking_url && <a className="text-sm font-semibold text-primary underline" href={shipment.tracking_url} target="_blank" rel="noreferrer">Track shipment</a>}
                    {shipment.label_url && <a className="text-sm font-semibold text-primary underline" href={shipment.label_url} target="_blank" rel="noreferrer">Open carrier label</a>}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="font-heading text-xl font-bold">Wallet activity</h2>
              <p className="mt-1 text-sm text-muted">Ledger changes and Stripe top-up status.</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <h3 className="font-semibold">Ledger</h3>
                {walletActivity.transactions.length === 0 && <p className="rounded-2xl border border-border bg-surface p-4 text-sm text-muted">No wallet transactions.</p>}
                {walletActivity.transactions.map((transaction) => (
                  <article key={transaction.reference} className="rounded-2xl border border-border bg-surface p-4 text-sm">
                    <p className="font-semibold">{transaction.shop_name ?? transaction.seller_email} · {transaction.kind}</p>
                    <p className="mt-1 text-muted">{transaction.description} · {transaction.status}</p>
                    <p className="mt-1">{money(transaction.amount)} · balance {money(transaction.balance_after ?? 0)}</p>
                    <p className="mt-1 text-xs text-muted">{new Date(transaction.created_at).toLocaleString()}</p>
                  </article>
                ))}
              </div>
              <div className="space-y-3">
                <h3 className="font-semibold">Stripe top-ups</h3>
                {walletActivity.topups.length === 0 && <p className="rounded-2xl border border-border bg-surface p-4 text-sm text-muted">No top-ups.</p>}
                {walletActivity.topups.map((topup) => (
                  <article key={topup.reference} className="rounded-2xl border border-border bg-surface p-4 text-sm">
                    <p className="font-semibold">{topup.shop_name ?? topup.seller_email}</p>
                    <p className="mt-1 text-muted">{topup.reference} · {topup.status}</p>
                    <p className="mt-1">{money(topup.amount)} · {new Date(topup.created_at).toLocaleString()}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
