"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { ArrowLeft, ArrowRight, MailCheck, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import {
  requestPasswordResetOtp,
  resendEmailOtp,
  verifyPasswordResetOtp,
  verifySellerRegistrationOtp,
  type LoginResponse,
} from "@/services/auth";
import { saveAuthSession } from "@/services/authSession";
import { setPasswordResetToken } from "@/services/passwordResetToken";

const RESEND_COOLDOWN_SECONDS = 60;

interface ConfirmOtpFormProps {
  email: string;
  purpose: string;
  countryCode?: string;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item: { msg?: string }) => item.msg)
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(". ");
    }
  }
  if (error instanceof Error) return error.message;
  return "Could not verify the code. Try again.";
}

export function ConfirmOtpForm({
  email,
  purpose,
  countryCode,
}: ConfirmOtpFormProps) {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [submitting, setSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(
    RESEND_COOLDOWN_SECONDS,
  );
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionSaveFailed, setSessionSaveFailed] = useState(false);
  const sessionRef = useRef<LoginResponse | null>(null);
  const normalizedEmail = email.trim().toLowerCase();
  const isRegistration = purpose === "registration";
  const isPasswordReset = purpose === "password_reset";
  const isValidFlow =
    normalizedEmail.length > 0 && (isRegistration || isPasswordReset);
  const code = digits.join("");

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(
      () => setResendCooldown((remaining) => remaining - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidFlow || code.length !== 6) {
      toast.error("Enter all 6 digits.");
      return;
    }

    setSubmitting(true);
    try {
      if (isRegistration) {
        const session = await verifySellerRegistrationOtp({
          email: normalizedEmail,
          otp: code,
        });
        sessionRef.current = session;
        await saveAuthSession({
          ...session,
          country_code: countryCode || undefined,
        });
        toast.success("Email confirmed.");
        router.replace("/onboarding/seller");
      } else {
        const response = await verifyPasswordResetOtp({
          email: normalizedEmail,
          otp: code,
        });
        if (!response.reset_token) {
          throw new Error("The reset session could not be created. Request a new code.");
        }
        setPasswordResetToken(response.reset_token);
        toast.success("Code confirmed.");
        router.replace("/reset-password");
      }
    } catch (error) {
      const message = getErrorMessage(error);
      if (sessionRef.current) {
        setSessionError(message);
        setSessionSaveFailed(true);
      } else {
        toast.error(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetrySessionSave = async () => {
    const session = sessionRef.current;
    if (!session) {
      toast.error("Confirm your email to continue.");
      return;
    }

    setSubmitting(true);
    try {
      await saveAuthSession({
        ...session,
        country_code: countryCode || undefined,
      });
      router.replace("/onboarding/seller");
    } catch (error) {
      const message = getErrorMessage(error);
      setSessionError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setSubmitting(true);
    try {
      if (isRegistration) {
        const response = await resendEmailOtp({ email: normalizedEmail });
        toast.success(response.detail);
      } else {
        await requestPasswordResetOtp({ email: normalizedEmail });
        toast.success("If an account exists, a new code was sent.");
      }
      setDigits(Array(6).fill(""));
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (!isValidFlow) {
    return (
      <section className="space-y-4">
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Confirmation unavailable
        </h1>
        <p className="text-sm text-muted">
          Start again to receive a new code.
        </p>
        <Link
          href="/register?role=seller"
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Register as a seller
        </Link>
      </section>
    );
  }

  if (sessionSaveFailed) {
    return (
      <section className="space-y-5 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck size={23} aria-hidden="true" />
        </span>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Email confirmed
        </h1>
        <p className="text-sm text-muted">
          We couldn&apos;t save your sign-in. Try again.
        </p>
        {sessionError && (
          <p role="alert" className="text-sm text-tertiary">
            {sessionError}
          </p>
        )}
        <Button
          type="button"
          fullWidth
          loading={submitting}
          onClick={handleRetrySessionSave}
        >
          Continue
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </section>
    );
  }

  return (
    <section className="space-y-6" aria-labelledby="confirm-otp-heading">
      <header>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck size={23} aria-hidden="true" />
        </span>
        <h1
          id="confirm-otp-heading"
          className="mt-5 font-heading text-3xl font-bold tracking-tight text-foreground"
        >
          {isRegistration ? "Confirm your email" : "Verify your email"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Enter the code sent to{" "}
          <span className="font-semibold text-foreground">{normalizedEmail}</span>.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5">
        <OtpCodeInput
          value={digits}
          onChange={setDigits}
          disabled={submitting}
        />
        <Button
          type="submit"
          fullWidth
          loading={submitting}
          disabled={code.length !== 6}
        >
          {isRegistration ? "Confirm email" : "Continue"}
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>

      <div className="flex flex-col items-center gap-3 text-sm">
        <button
          type="button"
          onClick={handleResend}
          disabled={submitting || resendCooldown > 0}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={15} aria-hidden="true" />
          {resendCooldown > 0
            ? `Resend code in ${resendCooldown}s`
            : "Send a new code"}
        </button>
        <Link
          href={isRegistration ? "/register?role=seller" : "/forgot-password"}
          className="inline-flex min-h-10 items-center gap-2 text-muted hover:text-foreground"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Change email
        </Link>
      </div>
    </section>
  );
}
