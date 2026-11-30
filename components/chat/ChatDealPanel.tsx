"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { Tag } from "lucide-react";
import { InputGroup } from "@/components/common/InputGroup";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import { formatPriceDraft, normalizePriceDraft } from "@/lib/listingInput";
import { previewSellerPrices } from "@/services/listings";
import { ChatPaymentDialog } from "@/components/chat/ChatPaymentDialog";
import {
  cancelServiceBooking,
  createServiceBooking,
  getServiceDeal,
  offerServiceQuote,
  respondToServiceQuote,
  type ServiceDeal,
} from "@/services/serviceChat";

const primary = "mt-3 min-h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60";
const secondary = "mt-2 min-h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm font-semibold disabled:opacity-60";

const formatMoney = (amount: string, currency: string) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(Number(amount));
const formatDate = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function errorText(reason: unknown) {
  if (axios.isAxiosError(reason)) {
    const detail = reason.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && typeof detail[0]?.msg === "string") return detail[0].msg;
  }
  return "That did not work. Please try again.";
}

type PriceHint = { key: string; text: string };

function SellerQuoteForm({ quote, busy, onSubmit }: {
  quote: ServiceDeal["quote"] | null;
  busy: boolean;
  onSubmit: (amount: number, note: string) => Promise<void>;
}) {
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");
  const [hint, setHint] = useState<PriceHint | null>(null);
  const priceValue = Number(price) > 0 ? price : null;

  useEffect(() => {
    if (!priceValue) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      previewSellerPrices({ regular_price: priceValue, sales_price: null }, controller.signal)
        .then((data) => {
          if (controller.signal.aborted || data.regular_price === null) return;
          const local = new Intl.NumberFormat(undefined, {
            style: "currency",
            currency: data.currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }).format(data.regular_price);
          setHint({ key: priceValue, text: `Approx. ${local}` });
        })
        .catch(() => {
          if (!controller.signal.aborted) setHint({ key: priceValue, text: "Local price unavailable." });
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [priceValue]);

  const helper = !priceValue
    ? "Enter your price in GBP."
    : hint?.key === priceValue
      ? hint.text
      : "Calculating local price...";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(price);
    if (!(amount > 0)) {
      setFormError("Enter a price greater than zero.");
      return;
    }
    setFormError("");
    await onSubmit(amount, note);
    setPrice("");
    setNote("");
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="mt-3 space-y-3 text-sm">
      {quote?.status === "offered" && <p className="rounded-2xl bg-surface p-3">Waiting for the customer to respond to {formatMoney(quote.amount, quote.currency)}. A new price replaces it.</p>}
      {quote?.status === "declined" && <p className="rounded-2xl bg-surface p-3">The customer declined {formatMoney(quote.amount, quote.currency)}.</p>}
      <InputGroup
        label="Price"
        helperText={<p className="text-xs text-muted" aria-live="polite">{helper}</p>}
      >
        <span aria-hidden="true" className="flex w-11 flex-none items-center justify-center border-r border-border bg-surface text-sm font-medium text-muted">£</span>
        <TextInput
          aria-label="Price in GBP"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={14}
          value={price}
          onChange={(event) => setPrice(normalizePriceDraft(event.target.value))}
          onBlur={(event) => setPrice(formatPriceDraft(event.target.value))}
          required
          disabled={busy}
          containerClassName="min-w-0 flex-1"
          className="min-h-12! rounded-none! border-0! bg-transparent! px-3.5! focus:border-transparent! focus:ring-0!"
        />
      </InputGroup>
      <TextArea
        label="Note (optional)"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={500}
        rows={2}
        showCount
      />
      {formError && <p role="alert" className="text-xs font-medium text-tertiary">{formError}</p>}
      <button type="submit" disabled={busy} className={primary}>{quote?.status === "offered" ? "Update price" : "Set price"}</button>
    </form>
  );
}

export function ChatDealPanel({ conversationId, seller, refreshKey, onChanged }: {
  conversationId: string;
  seller: boolean;
  refreshKey: number;
  onChanged?: () => void;
}) {
  const [deal, setDeal] = useState<ServiceDeal | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let active = true;
    getServiceDeal(conversationId)
      .then((value) => {
        if (!active) return;
        setDeal(value);
        setError("");
      })
      .catch((reason: unknown) => {
        console.error("Could not load price and booking.", reason);
        if (active) setError("Price and booking could not be loaded.");
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [conversationId, refreshKey]);

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
      setDeal(await getServiceDeal(conversationId));
      onChanged?.();
    } catch (reason) {
      console.error("Deal action failed.", reason);
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }, [conversationId, onChanged]);

  const quote = deal?.quote ?? null;
  const booking = deal?.booking && deal.booking.status !== "cancelled" ? deal.booking : null;

  function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const scheduled = new Date(String(data.get("scheduled")));
    const delivery = new Date(String(data.get("delivery")));
    if (Number.isNaN(scheduled.getTime()) || Number.isNaN(delivery.getTime())) {
      setError("Choose the booking and delivery date and time.");
      return;
    }
    void run(() => createServiceBooking(conversationId, {
      scheduled_at: scheduled.toISOString(),
      expected_delivery_at: delivery.toISOString(),
      note: String(data.get("note") ?? ""),
    }));
  }

  let content;
  if (!loaded) {
    content = <p className="mt-2 text-sm text-muted">Loading...</p>;
  } else if (booking?.status === "paid") {
    content = (
      <div className="mt-3 space-y-1 rounded-2xl bg-surface p-3 text-sm">
        <p className="font-semibold text-primary">Booked and paid</p>
        <p>{formatMoney(booking.amount, booking.currency)}</p>
        <p className="text-muted">Service: {formatDate(booking.scheduled_at)}</p>
        {booking.expected_delivery_at && <p className="text-muted">Expected delivery: {formatDate(booking.expected_delivery_at)}</p>}
        {booking.note && <p className="text-muted">Note: {booking.note}</p>}
      </div>
    );
  } else if (booking) {
    content = (
      <div className="mt-3 space-y-1 rounded-2xl bg-surface p-3 text-sm">
        <p className="font-semibold">{seller ? "Awaiting customer payment" : "Booking awaiting payment"}</p>
        <p>{formatMoney(booking.amount, booking.currency)}</p>
        <p className="text-muted">Service: {formatDate(booking.scheduled_at)}</p>
        {booking.expected_delivery_at && <p className="text-muted">Expected delivery: {formatDate(booking.expected_delivery_at)}</p>}
        {booking.note && <p className="text-muted">Note: {booking.note}</p>}
        {!seller && (
          <>
            <button type="button" disabled={busy} onClick={() => setPaying(true)} className={primary}>Pay now</button>
            <button type="button" disabled={busy} onClick={() => void run(() => cancelServiceBooking(conversationId, booking.id))} className={secondary}>Cancel booking</button>
          </>
        )}
      </div>
    );
  } else if (quote?.status === "accepted") {
    content = seller ? (
      <p className="mt-3 rounded-2xl bg-surface p-3 text-sm">Customer accepted {formatMoney(quote.amount, quote.currency)}. Waiting for them to book.</p>
    ) : (
      <form onSubmit={submitBooking} className="mt-3 space-y-3 text-sm">
        <p className="rounded-2xl bg-surface p-3">You accepted <strong>{formatMoney(quote.amount, quote.currency)}</strong>. Book a date to continue.</p>
        <TextInput label="Service date and time" name="scheduled" type="datetime-local" required disabled={busy} />
        <TextInput label="Expected delivery" name="delivery" type="datetime-local" required disabled={busy} />
        <TextArea label="Note (optional)" name="note" maxLength={1000} rows={2} disabled={busy} />
        <button type="submit" disabled={busy} className={primary}>Book now</button>
      </form>
    );
  } else if (quote?.status === "offered" && !seller) {
    content = (
      <div className="mt-3 text-sm">
        <p className="rounded-2xl bg-surface p-3">Price offered: <strong>{formatMoney(quote.amount, quote.currency)}</strong>{quote.note && <span className="block text-muted">{quote.note}</span>}</p>
        <button type="button" disabled={busy} onClick={() => void run(() => respondToServiceQuote(conversationId, quote.id, "accept"))} className={primary}>Accept price</button>
        <button type="button" disabled={busy} onClick={() => void run(() => respondToServiceQuote(conversationId, quote.id, "decline"))} className={secondary}>Decline</button>
      </div>
    );
  } else if (!seller) {
    content = <p className="mt-2 text-sm text-muted">{quote?.status === "declined" ? "You declined the last price. Wait for a new offer." : "The seller has not set a price yet."}</p>;
  } else {
    content = (
      <SellerQuoteForm
        quote={quote}
        busy={busy}
        onSubmit={(amount, note) => run(async () => {
          await offerServiceQuote(conversationId, amount, note);
        })}
      />
    );
  }

  return (
    <div className="mt-5 border-t border-border pt-4">
      <h3 className="flex items-center gap-2 font-semibold"><Tag size={17} className="text-primary" aria-hidden="true" /> Price and booking</h3>
      {content}
      {error && <p role="alert" className="mt-2 text-sm text-tertiary">{error}</p>}
      {paying && booking && (
        <ChatPaymentDialog
          conversationId={conversationId}
          bookingId={booking.id}
          onClose={() => setPaying(false)}
          onPaid={() => {
            setPaying(false);
            void run(async () => undefined);
          }}
        />
      )}
    </div>
  );
}
