"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { ArrowRight, Eye, EyeOff, KeyRound } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { TextInput } from "@/components/common/TextInput";
import { resetPassword } from "@/services/auth";
import {
  clearPasswordResetToken,
  getPasswordResetToken,
  hasPasswordResetToken,
  subscribeToPasswordResetToken,
} from "@/services/passwordResetToken";

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "Could not reset your password. Request a new code and try again.";
}

export function ResetPasswordForm() {
  const router = useRouter();
  const hasResetToken = useSyncExternalStore(
    subscribeToPasswordResetToken,
    hasPasswordResetToken,
    () => false,
  );
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = getPasswordResetToken();
    if (!token) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("new_password") ?? "");
    const confirmPassword = String(formData.get("confirm_password") ?? "");
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, password);
      clearPasswordResetToken();
      toast.success("Password updated. Sign in with your new password.");
      router.replace("/login");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (!hasResetToken) {
    return (
      <section className="space-y-4">
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Reset session expired
        </h1>
        <p className="text-sm text-muted">Request a new code to continue.</p>
        <Link
          href="/forgot-password"
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary"
        >
          Request a new code
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-6" aria-labelledby="reset-password-heading">
      <header>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <KeyRound size={22} aria-hidden="true" />
        </span>
        <h1
          id="reset-password-heading"
          className="mt-5 font-heading text-3xl font-bold tracking-tight text-foreground"
        >
          Choose a new password
        </h1>
        <p className="mt-2 text-sm text-muted">Use at least 8 characters.</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4">
        <TextInput
          label="New password"
          name="new_password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          placeholder="At least 8 characters"
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="flex min-h-10 min-w-10 items-center justify-center rounded-lg text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          }
        />
        <TextInput
          label="Confirm new password"
          name="confirm_password"
          type={showConfirmPassword ? "text" : "password"}
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          rightElement={
            <button
              type="button"
              onClick={() =>
                setShowConfirmPassword((visible) => !visible)
              }
              className="flex min-h-10 min-w-10 items-center justify-center rounded-lg text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
              aria-label={
                showConfirmPassword ? "Hide password" : "Show password"
              }
            >
              {showConfirmPassword ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          }
        />
        <Button type="submit" fullWidth loading={submitting}>
          Update password
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
    </section>
  );
}
