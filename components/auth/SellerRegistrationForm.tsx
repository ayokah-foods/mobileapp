"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AxiosError } from "axios";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Store,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { TextInput } from "@/components/common/TextInput";
import {
  registerSeller,
  resendEmailOtp,
  verifyEmailOtp,
} from "@/services/auth";
import { collectRegistrationDeviceData } from "@/services/deviceData";

type RegistrationStage = "details" | "verification" | "complete";

interface ApiErrorDetail {
  msg?: string;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item: ApiErrorDetail) => item.msg)
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(". ");
    }
  }

  return "We could not complete that request. Please try again.";
}

export function SellerRegistrationForm() {
  const [stage, setStage] = useState<RegistrationStage>("details");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(30);

  useEffect(() => {
    if (stage !== "verification" || resendCooldown <= 0) return;
    const timer = window.setTimeout(
      () => setResendCooldown((remaining) => remaining - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown, stage]);

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const firstName = String(formData.get("first_name") ?? "").trim();
    const lastName = String(formData.get("last_name") ?? "").trim();
    const normalizedEmail = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase();
    const phone = String(formData.get("phone") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirm_password") ?? "");
    const referralCode = String(formData.get("referral_code") ?? "").trim();

    if (password !== confirmPassword) {
      toast.error("Your passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      toast.error("Please accept the terms and privacy policy to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const deviceData = await collectRegistrationDeviceData();
      await registerSeller({
        first_name: firstName,
        last_name: lastName,
        email: normalizedEmail,
        phone,
        password,
        role: "seller",
        accepted_terms: true,
        ...(referralCode ? { referral_code: referralCode } : {}),
        ...(deviceData ? { device_data: deviceData } : {}),
      });
      setEmail(normalizedEmail);
      setStage("verification");
      setResendCooldown(30);
      toast.success("Account created. Check your email for the verification code.");
    } catch (error) {
      const message = getErrorMessage(error);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await verifyEmailOtp({ email, otp });
      setStage("complete");
      toast.success("Your email has been verified.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setSubmitting(true);
    try {
      const response = await resendEmailOtp({ email });
      setResendCooldown(30);
      toast.success(response.detail);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (stage === "verification") {
    return (
      <section aria-labelledby="seller-verify-heading" className="space-y-6">
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <MailCheck size={23} aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
            One last step
          </p>
          <h1
            id="seller-verify-heading"
            className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground"
          >
            Check your inbox
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            We sent a verification code to{" "}
            <span className="font-semibold text-foreground">{email}</span>.
            Enter it below to activate your seller account.
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-5">
          <TextInput
            id="seller-otp"
            label="Email verification code"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            minLength={6}
            required
            value={otp}
            onChange={(event) =>
              setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="Enter your 6-digit code"
            helperText="The code expires after 15 minutes. Check your spam folder if needed."
          />
          <Button type="submit" fullWidth loading={submitting}>
            Verify email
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
            href="/become-a-seller"
            className="inline-flex min-h-10 items-center gap-2 text-muted hover:text-foreground"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to seller information
          </Link>
        </div>
      </section>
    );
  }

  if (stage === "complete") {
    return (
      <section
        aria-labelledby="seller-complete-heading"
        className="rounded-3xl border border-border bg-surface p-6 text-center sm:p-8"
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <BadgeCheck size={28} aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
          Email verified
        </p>
        <h1
          id="seller-complete-heading"
          className="mt-2 font-heading text-2xl font-bold text-foreground sm:text-3xl"
        >
          Welcome to Àyòkáh
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Your account is active. You can now continue exploring Àyòkáh and get
          ready to set up your seller profile.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Explore Àyòkáh
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <Link
          href="/become-a-seller"
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to seller information
        </Link>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
          <Store size={14} aria-hidden="true" />
          Seller registration
        </p>
        <h1
          id="seller-register-heading"
          className="mt-3 font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl"
        >
          Let&apos;s get your shop started.
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Create your seller account. We&apos;ll email you a code to verify your
          address.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 text-xs font-medium text-muted">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5">
          <ShieldCheck size={14} className="text-primary" aria-hidden="true" />
          Secure registration
        </span>
        <Link
          href="/seller-fees"
          className="inline-flex min-h-8 items-center rounded-full border border-border bg-surface px-3 py-1.5 transition-colors hover:text-primary"
        >
          View seller fees
        </Link>
      </div>

      <form
        aria-labelledby="seller-register-heading"
        onSubmit={handleRegister}
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="First name"
            name="first_name"
            autoComplete="given-name"
            maxLength={100}
            required
            placeholder="Your first name"
          />
          <TextInput
            label="Last name"
            name="last_name"
            autoComplete="family-name"
            maxLength={100}
            required
            placeholder="Your last name"
          />
        </div>

        <TextInput
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          placeholder="you@example.com"
        />

        <TextInput
          label="Phone number"
          name="phone"
          type="tel"
          autoComplete="tel"
          maxLength={30}
          required
          placeholder="Include your country calling code"
          helperText="Use an active number where we can reach you."
        />

        <TextInput
          label="Password"
          name="password"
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
          label="Confirm password"
          name="confirm_password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          placeholder="Enter your password again"
        />

        <TextInput
          label="Referral code (optional)"
          name="referral_code"
          autoComplete="off"
          maxLength={12}
          placeholder="Have a referral code?"
        />

        <Checkbox
          checked={acceptedTerms}
          onChange={(event) => setAcceptedTerms(event.target.checked)}
          label="I agree to the Terms and Conditions and Privacy Policy."
        />
        <p className="-mt-3 pl-8 text-xs leading-5 text-muted">
          Read our{" "}
          <a
            href="https://ayokah.co.uk/terms-condition"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline underline-offset-2"
          >
            Terms and Conditions
          </a>{" "}
          and{" "}
          <a
            href="https://ayokah.co.uk/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline underline-offset-2"
          >
            Privacy Policy
          </a>
          .
        </p>
        <p className="-mt-2 text-xs leading-5 text-muted">
          If you accept analytics cookies, we may include a pseudonymous
          browser identifier and basic device details with registration
          activity to help protect referral rewards. Registration works without
          analytics consent.
        </p>

        <Button type="submit" fullWidth loading={submitting}>
          Create seller account
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}
