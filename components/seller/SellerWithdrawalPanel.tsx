"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import { Button } from "@/components/common";
import {
  fetchPayoutBalance,
  fetchPayoutRequests,
  requestWithdrawal,
  type PayoutBalance,
  type PayoutRequest,
} from "@/services/sellerPayouts";

function money(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && typeof error.response?.data?.detail === "string") {
    return error.response.data.detail;
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

const STATUS_STYLES: Record<PayoutRequest["status"], string> = {
  pending: "bg-secondary/15 text-foreground",
  paid: "bg-primary/10 text-primary",
  rejected: "bg-tertiary/10 text-tertiary",
};

export default function SellerWithdrawalPanel() {
  const [balance, setBalance] = useState<PayoutBalance | null>(null);
  const [requests, setRequests] = useState<PayoutRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const [nextBalance, nextRequests] = await Promise.all([
        fetchPayoutBalance(signal),
        fetchPayoutRequests(signal),
      ]);
      if (signal?.aborted) return;
      setBalance(nextBalance);
      setRequests(nextRequests);
      setError(null);
    } catch (requestError) {
      if (!signal?.aborted) setError(errorMessage(requestError));
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      fetchPayoutBalance(controller.signal),
      fetchPayoutRequests(controller.signal),
    ])
      .then(([nextBalance, nextRequests]) => {
        if (controller.signal.aborted) return;
        setBalance(nextBalance);
        setRequests(nextRequests);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(requestError));
      });
    return () => controller.abort();
  }, []);

  async function submit(currency: string) {
    setSubmitting(true);
    try {
      const created = await requestWithdrawal(currency);
      toast.success(`Withdrawal ${created.reference} sent for payment.`);
      setConfirming(null);
      await load();
    } catch (requestError) {
      toast.error(errorMessage(requestError));
      await load();
      setConfirming(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-label="Withdrawals" className="space-y-4">
      <div className="rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">Available to withdraw</h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          Earnings from paid orders that have been delivered, minus our{" "}
          {Math.round((balance?.commission_rate ?? 0.05) * 100)}% commission on each item.
          An admin pays approved requests to your bank account.
        </p>

        {error && <p role="alert" className="mt-3 text-sm text-tertiary">{error}</p>}

        {balance && balance.available.length === 0 && (
          <p className="mt-4 text-sm text-muted">
            Nothing available yet. Earnings appear here once an order is delivered.
          </p>
        )}

        {balance?.available.map((line) => (
          <div key={line.currency} className="mt-4 rounded-xl border border-border bg-surface p-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted">Gross ({line.items} item{line.items === 1 ? "" : "s"})</dt>
                <dd className="font-semibold text-foreground">{money(line.gross, line.currency)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Commission</dt>
                <dd className="font-semibold text-foreground">−{money(line.commission, line.currency)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">You receive</dt>
                <dd className="font-heading text-lg font-bold text-primary">{money(line.net, line.currency)}</dd>
              </div>
            </dl>

            {!balance.has_payout_account ? (
              <p className="mt-4 text-sm text-muted">
                <Link href="/seller/payout" className="font-semibold text-primary hover:underline">
                  Add your bank details
                </Link>{" "}
                to withdraw.
              </p>
            ) : confirming === line.currency ? (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <p className="text-sm text-foreground">
                  Withdraw {money(line.net, line.currency)} to your bank account?
                </p>
                <div className="flex gap-2">
                  <Button loading={submitting} onClick={() => void submit(line.currency)}>
                    Confirm
                  </Button>
                  <Button variant="outline" disabled={submitting} onClick={() => setConfirming(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button className="mt-4" onClick={() => setConfirming(line.currency)}>
                Withdraw {money(line.net, line.currency)}
              </Button>
            )}
          </div>
        ))}
      </div>

      {requests.length > 0 && (
        <div className="rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Withdrawal requests</h2>
          <ul className="divide-y divide-border">
            {requests.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-medium text-foreground">{request.reference}</p>
                  <p className="text-xs text-muted">
                    {new Date(request.created_at).toLocaleDateString()} ·{" "}
                    {request.bank_name} ····{request.account_last4}
                  </p>
                  {request.status === "rejected" && request.admin_note && (
                    <p className="mt-1 text-xs text-tertiary">{request.admin_note}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-foreground">
                    {money(request.net_amount, request.currency)}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_STYLES[request.status]}`}>
                    {request.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
