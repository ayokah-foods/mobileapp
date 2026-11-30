"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import { Capacitor } from "@capacitor/core";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { X } from "lucide-react";
import { getStripeAppearance } from "@/lib/stripeAppearance";
import {
  confirmServiceBookingPayment,
  startServiceBookingPayment,
  type ServiceBookingPayment,
} from "@/services/serviceChat";

function PayForm({
  conversationId,
  bookingId,
  payment,
  onPaid,
}: {
  conversationId: string;
  bookingId: string;
  payment: ServiceBookingPayment;
  onPaid: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError("");
    try {
      const origin = Capacitor.isNativePlatform()
        ? "https://ayokah.co.uk"
        : window.location.origin;
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${origin}/account/chat/${encodeURIComponent(conversationId)}`,
        },
        redirect: "if_required",
      });
      if (result.error) {
        setError(
          result.error.message ??
            "Payment was not completed. Please try again.",
        );
        return;
      }
      if (result.paymentIntent?.status !== "succeeded") {
        setError("Payment is still processing. Check the chat shortly.");
        return;
      }
      await confirmServiceBookingPayment(
        conversationId,
        bookingId,
        result.paymentIntent.id,
      );
      onPaid();
    } catch (reason) {
      console.error("Booking payment failed.", reason);
      const detail = axios.isAxiosError(reason)
        ? reason.response?.data?.detail
        : null;
      setError(
        typeof detail === "string"
          ? detail
          : "Payment could not be confirmed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <PaymentElement />
      {error && (
        <p role="alert" className="text-sm font-medium text-tertiary">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!stripe || submitting}
        className="min-h-11 w-full rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60"
      >
        {submitting
          ? "Processing..."
          : `Pay ${new Intl.NumberFormat("en-GB", { style: "currency", currency: payment.currency }).format(Number(payment.amount))}`}
      </button>
    </form>
  );
}

export function ChatPaymentDialog({
  conversationId,
  bookingId,
  onClose,
  onPaid,
}: {
  conversationId: string;
  bookingId: string;
  onClose: () => void;
  onPaid: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [payment, setPayment] = useState<ServiceBookingPayment | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    ref.current?.showModal();
    let active = true;
    startServiceBookingPayment(conversationId, bookingId)
      .then((value) => {
        if (active) setPayment(value);
      })
      .catch((reason: unknown) => {
        console.error("Could not start booking payment.", reason);
        const detail = axios.isAxiosError(reason)
          ? reason.response?.data?.detail
          : null;
        if (active)
          setError(
            typeof detail === "string"
              ? detail
              : "Payment could not be started.",
          );
      });
    return () => {
      active = false;
    };
  }, [bookingId, conversationId]);

  const stripePromise = useMemo(
    () => (payment ? loadStripe(payment.publishable_key) : null),
    [payment],
  );

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label="Pay for booking"
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-3xl bg-background p-5 text-foreground backdrop:bg-black/50"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-bold">Pay for booking</h2>
        <button
          type="button"
          aria-label="Close payment"
          onClick={() => ref.current?.close()}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-tertiary">
          {error}
        </p>
      )}
      {!payment && !error && (
        <p className="mt-4 text-sm text-muted">Preparing secure payment...</p>
      )}
      {payment && stripePromise && (
        <Elements
          stripe={stripePromise}
          options={{
            clientSecret: payment.client_secret,
            appearance: getStripeAppearance(),
          }}
        >
          <PayForm
            conversationId={conversationId}
            bookingId={bookingId}
            payment={payment}
            onPaid={() => {
              ref.current?.close();
              onPaid();
            }}
          />
        </Elements>
      )}
    </dialog>
  );
}
