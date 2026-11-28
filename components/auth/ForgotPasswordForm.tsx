"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { ArrowLeft, ArrowRight, KeyRound } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { TextInput } from "@/components/common/TextInput";
import { requestPasswordResetOtp } from "@/services/auth";

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "Could not send a code. Try again.";
}

export function ForgotPasswordForm({ initialEmail = "" }: { initialEmail?: string }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase();

    setSubmitting(true);
    try {
      await requestPasswordResetOtp({ email });
      toast.success("If an account exists, a code was sent.");
      const query = new URLSearchParams({
        email,
        purpose: "password_reset",
      });
      router.push(`/confirm-otp?${query.toString()}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6" aria-labelledby="forgot-password-heading">
      <header>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <KeyRound size={22} aria-hidden="true" />
        </span>
        <h1
          id="forgot-password-heading"
          className="mt-5 font-heading text-3xl font-bold tracking-tight text-foreground"
        >
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-muted">
          Enter your email to get a reset code.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4">
        <TextInput
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          defaultValue={initialEmail}
          placeholder="you@example.com"
        />
        <Button type="submit" fullWidth loading={submitting}>
          Send code
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>

      <Link
        href="/login"
        className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-foreground"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to sign in
      </Link>
    </section>
  );
}
