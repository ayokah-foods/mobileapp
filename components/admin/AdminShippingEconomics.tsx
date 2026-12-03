"use client";

import { useEffect, useState } from "react";
import {
  fetchAdminDashboardSummary,
  type AdminDashboardSummary,
} from "@/services/adminDashboard";

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      currencyDisplay: "code",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function AdminShippingEconomics() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminDashboardSummary()
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((error: unknown) => {
        console.error("Could not load shipping economics.", error);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!summary) return null;
  const service = summary.shipping_service;
  const count = (value: number) => new Intl.NumberFormat().format(value);

  const rows: { label: string; value: string; accent?: boolean }[] = [
    { label: "Shipments charged", value: count(service.booked_shipments) },
    {
      label: "Seller charges",
      value: money(service.collected_total, service.currency),
    },
    {
      label: "Provider cost",
      value: money(service.provider_cost, service.currency),
    },
    {
      label: "Service revenue",
      value: money(service.service_revenue, service.currency),
      accent: true,
    },
    { label: "Booking failures", value: count(service.booking_failures) },
    {
      label: "Checkout shipping collected",
      value: money(summary.metrics.shipping_collected, summary.currency),
    },
    {
      label: "Checkout provider cost",
      value: money(summary.checkout_provider_cost, summary.currency),
    },
  ];

  return (
    <div className="rounded-2xl border border-border bg-background p-5 sm:p-6">
      <h2 className="font-heading text-xl font-bold">Economics</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-sm text-muted">{row.label}</dt>
            <dd
              className={`mt-1 text-xl font-bold ${
                row.accent ? "text-primary" : ""
              }`}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
