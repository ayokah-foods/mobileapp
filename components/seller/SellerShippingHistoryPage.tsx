"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Download, ExternalLink, PackageCheck } from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  fetchSellerShipments,
  type SellerShipment,
} from "@/services/sellerShipping";

const money = (amount: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(amount);

function errorText(error: unknown) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : "Could not load shipment history.";
}

export default function SellerShippingHistoryPage() {
  const [shipments, setShipments] = useState<SellerShipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchSellerShipments()
      .then((result) => {
        if (active) setShipments(result);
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
  }, [attempt]);

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
          Seller shipping
        </p>
        <h1 className="font-heading text-3xl font-bold">Shipment history</h1>
        <p className="text-sm leading-6 text-muted">
          Open labels, track deliveries, and review every shipment detail.
        </p>
      </header>
      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary">
          <p>{error}</p>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setLoading(true);
              setError("");
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {loading ? (
        <p role="status" className="text-sm text-muted">Loading shipments...</p>
      ) : shipments.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
          No shipments yet.
        </p>
      ) : (
        <div className="space-y-4">
          {shipments.map((shipment) => (
            <article key={shipment.id} className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <PackageCheck className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-heading text-lg font-bold">
                      {shipment.reference}
                    </h2>
                    <p className="text-sm capitalize text-muted">
                      {shipment.provider} · {shipment.status.replaceAll("_", " ")}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">{money(shipment.total_gbp)}</p>
                  <p className="text-xs text-muted">
                    Carrier {money(shipment.carrier_cost_gbp)} + fee{" "}
                    {money(shipment.service_fee_gbp)}
                  </p>
                </div>
              </div>

              <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium uppercase text-muted">Created</dt>
                  <dd className="mt-1 text-sm">{new Date(shipment.created_at).toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase text-muted">Expected delivery</dt>
                  <dd className="mt-1 text-sm">{shipment.expected_delivery ?? "Not provided"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase text-muted">Tracking number</dt>
                  <dd className="mt-1 wrap-break-words text-sm">{shipment.tracking_number ?? "Not provided"}</dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <dt className="text-xs font-medium uppercase text-muted">Pickup from</dt>
                  <dd className="mt-1 text-sm">
                    {shipment.origin.name}<br />
                    {shipment.origin.address_line ?? shipment.origin.address},{" "}
                    {shipment.origin.city}, {shipment.origin.state}{" "}
                    {shipment.origin.postal_code}, {shipment.origin.country}
                    {shipment.origin.phone && <><br />{shipment.origin.phone}</>}
                    {shipment.origin.email && <><br />{shipment.origin.email}</>}
                  </dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <dt className="text-xs font-medium uppercase text-muted">Deliver to</dt>
                  <dd className="mt-1 text-sm">
                    {shipment.destination.recipient_name}<br />
                    {shipment.destination.address_line ?? shipment.destination.address},{" "}
                    {shipment.destination.city}, {shipment.destination.state}{" "}
                    {shipment.destination.postal_code}, {shipment.destination.country}
                    {(shipment.destination.recipient_phone ?? shipment.destination.phone) && (
                      <><br />{shipment.destination.recipient_phone ?? shipment.destination.phone}</>
                    )}
                    {(shipment.destination.recipient_email ?? shipment.destination.email) && (
                      <><br />{shipment.destination.recipient_email ?? shipment.destination.email}</>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase text-muted">Parcel</dt>
                  <dd className="mt-1 text-sm">
                    {shipment.parcel.description}<br />
                    {shipment.parcel.weight} {shipment.parcel.weight_unit} ·{" "}
                    {shipment.parcel.length} × {shipment.parcel.width} ×{" "}
                    {shipment.parcel.height} {shipment.parcel.size_unit}<br />
                    Value {money(shipment.parcel.declared_value)}
                  </dd>
                </div>
              </dl>

              {shipment.external_reference && (
                <p className="mt-4 text-sm text-muted">
                  Order reference: {shipment.external_reference}
                </p>
              )}
              {shipment.failure_reason && (
                <p className="mt-4 rounded-xl border border-tertiary/30 bg-tertiary/5 p-3 text-sm text-tertiary">
                  {shipment.failure_reason}
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-5">
                {shipment.label_url && (
                  <a href={shipment.label_url} target="_blank" rel="noreferrer">
                    <Button type="button">
                      <Download className="size-4" aria-hidden="true" />
                      Download label
                    </Button>
                  </a>
                )}
                {shipment.tracking_url && (
                  <a href={shipment.tracking_url} target="_blank" rel="noreferrer">
                    <Button type="button" variant="outline">
                      <ExternalLink className="size-4" aria-hidden="true" />
                      Track shipment
                    </Button>
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
