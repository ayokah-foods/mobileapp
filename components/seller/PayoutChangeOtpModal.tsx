"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import {
  requestPayoutChangeOtp,
  verifyPayoutChangeOtp,
} from "@/services/auth";

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          "msg" in item &&
          typeof item.msg === "string"
            ? item.msg
            : null,
        )
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(". ");
    }
  }
  if (error instanceof Error) return error.message;
  return "We could not confirm this payout change. Please try again.";
}

export default function PayoutChangeOtpModal({
  email,
  onClose,
  onConfirm,
}: {
  email: string;
  onClose: () => void;
  onConfirm: (verificationToken: string) => Promise<void>;
}) {
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = otp.join("");
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }

    setSubmitting(true);
    setError(null);
    let otpVerified = false;
    try {
      const { verification_token: verificationToken } =
        await verifyPayoutChangeOtp(email, code);
      otpVerified = true;
      await onConfirm(verificationToken);
    } catch (submitError) {
      const message = getErrorMessage(submitError);
      setError(
        otpVerified
          ? `${message} The code has been used. Request a new code before trying again.`
          : message,
      );
      if (otpVerified) setOtp(Array(6).fill(""));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError(null);
    try {
      await requestPayoutChangeOtp();
      setOtp(Array(6).fill(""));
      toast.success("A new payout confirmation code has been sent.");
    } catch (resendError) {
      setError(getErrorMessage(resendError));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="payout-otp-title"
        aria-describedby="payout-otp-description"
        className="max-h-[min(90vh,40rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-background shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div>
            <h2
              id="payout-otp-title"
              className="text-lg font-semibold text-foreground"
            >
              Confirm payout change
            </h2>
            <p
              id="payout-otp-description"
              className="mt-1 text-sm leading-6 text-muted"
            >
              Enter the 6-digit code sent to {email}. It expires in 10 minutes.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close verification dialog"
            onClick={onClose}
            disabled={submitting || resending}
            className="rounded-lg p-2 text-muted hover:bg-surface hover:text-foreground disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary"
            >
              {error}
            </p>
          )}
          <OtpCodeInput
            value={otp}
            onChange={(value) => {
              setOtp(value);
              setError(null);
            }}
            disabled={submitting || resending}
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={handleResend}
              loading={resending}
              disabled={submitting}
            >
              Resend code
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={resending || otp.join("").length !== 6}
            >
              Verify and save payout
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
