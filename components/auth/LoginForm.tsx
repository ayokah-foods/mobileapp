"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { ArrowRight, Eye, EyeOff, LogIn } from "lucide-react";
import toast from "react-hot-toast";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { Button } from "@/components/common/Button";
import { TextInput } from "@/components/common/TextInput";
import { loginSeller } from "@/services/auth";
import { getRoleHomePath } from "@/services/authRoutes";
import { saveAuthSession } from "@/services/authSession";

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "We could not sign you in. Please check your details and try again.";
}

export function LoginForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    try {
      const session = await loginSeller({
        email: String(formData.get("email") ?? "")
          .trim()
          .toLowerCase(),
        password: String(formData.get("password") ?? ""),
      });
      await saveAuthSession(session);
      toast.success("You’re signed in.");
      router.replace(getRoleHomePath(session.user.role) ?? "/");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6" aria-labelledby="login-heading">
      <header>
        <h1
          id="login-heading"
          className="mt-4 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
        >
          Sign in to Àyòkáh
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4">
        <TextInput
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          maxLength={254}
          onChange={(event) => {
            event.currentTarget.value = event.currentTarget.value.toLowerCase();
          }}
          required
          placeholder="you@example.com"
        />
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="login-password"
              className="text-sm font-medium text-foreground"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <TextInput
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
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
        </div>
        <Button type="submit" fullWidth loading={submitting}>
          Sign in
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      <SocialAuthButtons />

      <div className="space-y-2 text-center text-sm text-muted">
        <p>
          New to Àyòkáh?{" "}
          <Link
            href="/register?role=customer"
            className="font-semibold text-primary hover:underline"
          >
            Create a customer account
          </Link>
        </p>
        <p>
          Want to sell?{" "}
          <Link
            href="/register?role=seller"
            className="font-semibold text-primary hover:underline"
          >
            Create a seller account
          </Link>
        </p>
      </div>
    </section>
  );
}
