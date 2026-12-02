"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { Capacitor } from "@capacitor/core";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { Wallet } from "lucide-react";
import { Button } from "@/components/common/Button";
import { TextInput } from "@/components/common/TextInput";
import { getStripeAppearance } from "@/lib/stripeAppearance";
import {
  confirmShippingTopUp,
  createShippingTopUp,
  fetchShippingWallet,
  transferShippingEarnings,
  type SellerShippingWallet,
  type StripeShippingTopUp,
} from "@/services/sellerShipping";

const money = (amount: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(amount);

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : fallback;
}

function TopUpPaymentForm({
  payment,
  onPaid,
}: {
  payment: StripeShippingTopUp;
  onPaid: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    setError("");
    try {
      const origin = Capacitor.isNativePlatform()
        ? "https://ayokah.co.uk"
        : window.location.origin;
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${origin}/seller/shipping-service/top-up`,
        },
        redirect: "if_required",
      });
      if (result.error) {
        setError(result.error.message ?? "Payment was not completed.");
        return;
      }
      if (result.paymentIntent?.status !== "succeeded") {
        setError("Payment is still processing. Your wallet will update shortly.");
        return;
      }
      onPaid();
    } catch (reason) {
      setError(errorText(reason, "Payment could not be completed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <PaymentElement />
      {error && <p role="alert" className="text-sm text-tertiary">{error}</p>}
      <Button type="submit" disabled={!stripe} loading={busy} fullWidth>
        {busy ? "Processing..." : `Pay ${money(payment.amount)}`}
      </Button>
    </form>
  );
}

export default function SellerShippingTopUpPage() {
  const [wallet, setWallet] = useState<SellerShippingWallet | null>(null);
  const [amount, setAmount] = useState("5.00");
  const [payment, setPayment] = useState<StripeShippingTopUp | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetchShippingWallet()
      .then((result) => {
        if (active) setWallet(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(errorText(reason, "Could not load shipping wallet."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stripePromise = useMemo(
    () => (payment ? loadStripe(payment.publishable_key) : null),
    [payment],
  );

  async function startTopup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      setPayment(await createShippingTopUp(Number(amount)));
    } catch (reason) {
      setError(errorText(reason, "Could not start wallet top-up."));
    } finally {
      setBusy(false);
    }
  }

  async function onTopupPaid() {
    const reference = payment?.reference;
    setPayment(null);
    setNotice("Verifying your Stripe payment...");
    if (!reference) return;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      try {
        const confirmation = await confirmShippingTopUp(reference);
        if (confirmation.wallet_status === "completed" && confirmation.wallet) {
          setWallet(confirmation.wallet);
          setNotice("Your shipping wallet has been funded.");
          return;
        }
      } catch {
        // The verified webhook can still complete the same top-up.
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    const latest = await fetchShippingWallet().catch(() => null);
    if (latest) setWallet(latest);
    setNotice(
      "Stripe reports your payment succeeded. Wallet confirmation is pending; do not pay again.",
    );
  }

  async function moveEarnings() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const transfer = await transferShippingEarnings();
      setWallet(await fetchShippingWallet());
      setNotice(
        `${money(transfer.amount)} in available GBP earnings moved to your shipping wallet.`,
      );
    } catch (reason) {
      setError(errorText(reason, "Could not transfer available earnings."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
          Seller shipping
        </p>
        <h1 className="font-heading text-3xl font-bold">Top up</h1>
        <p className="text-sm leading-6 text-muted">
          Fund the GBP wallet used to purchase shipment labels.
        </p>
      </header>
      {error && (
        <p role="alert" className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
          {notice}
        </p>
      )}
      <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 flex gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Wallet className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm text-muted">Shipping wallet</p>
            <p className="text-2xl font-bold">
              {loading ? "…" : money(wallet?.balance ?? 0)}
            </p>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <section className="space-y-4">
            <div>
              <h2 className="font-heading text-xl font-bold">Add funds with Stripe</h2>
              <p className="mt-1 text-sm text-muted">Minimum top-up is more than £1.</p>
            </div>
            <form onSubmit={startTopup} className="space-y-3">
              <TextInput
                label="Amount (GBP)"
                type="number"
                min="1.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
              <Button disabled={busy} loading={busy} fullWidth>
                Add funds
              </Button>
            </form>
            {payment && stripePromise && (
              <div className="border-t border-border pt-4">
                <Elements
                  stripe={stripePromise}
                  options={{
                    clientSecret: payment.client_secret,
                    appearance: getStripeAppearance(),
                  }}
                >
                  <TopUpPaymentForm payment={payment} onPaid={onTopupPaid} />
                </Elements>
              </div>
            )}
          </section>
          <section className="space-y-4 md:border-l md:border-border md:pl-6">
            <div>
              <h2 className="font-heading text-xl font-bold">Move seller earnings</h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Transfer all currently available GBP earnings.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              fullWidth
              loading={busy}
              disabled={busy || (wallet?.available_earnings_gbp ?? 0) <= 0}
              onClick={moveEarnings}
            >
              Transfer {money(wallet?.available_earnings_gbp ?? 0)}
            </Button>
          </section>
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="font-heading text-xl font-bold">Wallet activity</h2>
        {wallet?.transactions.length ? (
          <div className="space-y-3">
            {wallet.transactions.map((transaction) => (
              <article key={transaction.reference} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold">{transaction.description}</p>
                    <p className="mt-1 text-xs text-muted">
                      {new Date(transaction.created_at).toLocaleString()}
                    </p>
                  </div>
                  <p className="font-bold">{money(transaction.amount)}</p>
                </div>
                <p className="mt-2 text-sm text-muted">
                  {transaction.status} · Balance {money(transaction.balance_after)}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
            No wallet activity yet.
          </p>
        )}
      </section>
    </section>
  );
}
