"use client";

import { useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { refundServiceOrder, type CustomerOrder } from "@/services/customerOrders";

export function ServiceRefundPanel({ order }: Readonly<{ order: CustomerOrder }>) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (order.order_type !== "service" || order.status !== "processing") return null;

  async function refund() {
    setBusy(true);
    try {
      await refundServiceOrder(order.id);
      toast.success("Refund started. It returns to your original payment method.");
      await queryClient.invalidateQueries();
    } catch (error) {
      toast.error(
        axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
          ? error.response.data.detail
          : "The refund could not be processed. Please try again.",
      );
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  if (!order.can_refund) {
    return (
      <p className="mt-3 rounded-2xl bg-surface p-3 text-sm text-muted">
        The 12-hour refund window has passed. For help with this booking,{" "}
        <Link href="/contact-us" className="font-semibold text-primary underline">
          contact support
        </Link>
        .
      </p>
    );
  }

  return (
    <div className="mt-3 rounded-2xl bg-surface p-3 text-sm">
      <p className="text-muted">
        You can request a full refund until{" "}
        <span className="font-semibold text-foreground">
          {order.refund_deadline ? new Date(order.refund_deadline).toLocaleString() : "12 hours after payment"}
        </span>
        . After that, you will need to contact support.
      </p>
      {confirming ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void refund()} className="min-h-11 rounded-xl bg-tertiary px-4 font-semibold text-tertiary-foreground disabled:opacity-60">
            {busy ? "Refunding..." : "Yes, refund me"}
          </button>
          <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="min-h-11 rounded-xl border border-border bg-background px-4 font-semibold">
            Keep booking
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="mt-3 min-h-11 rounded-xl border border-border bg-background px-4 font-semibold">
          Request refund
        </button>
      )}
    </div>
  );
}
