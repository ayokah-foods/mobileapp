"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { PhoneInputGroup } from "@/components/common/PhoneInputGroup";
import { TextInput } from "@/components/common/TextInput";
import { registerSeller } from "@/services/auth";
import { FALLBACK_COUNTRY, type Country } from "@/services/countries";
import { collectRegistrationDeviceData } from "@/services/deviceData";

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

  if (error instanceof Error) return error.message;
  return "We could not complete that request. Please try again.";
}

export function SellerRegistrationForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [phoneCountry, setPhoneCountry] = useState<Country>(FALLBACK_COUNTRY);
  const [phoneNumber, setPhoneNumber] = useState("");

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const firstName = String(formData.get("first_name") ?? "").trim();
    const lastName = String(formData.get("last_name") ?? "").trim();
    const normalizedEmail = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase();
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

    const nationalNumber = phoneNumber.startsWith(phoneCountry.dial_code)
      ? phoneNumber.slice(phoneCountry.dial_code.length).replace(/\D/g, "")
      : phoneNumber.replace(/\D/g, "");
    if (nationalNumber.length !== phoneCountry.phone_digits) {
      toast.error("Enter a valid phone number for the selected country.");
      return;
    }

    setSubmitting(true);
    try {
      const deviceData = await collectRegistrationDeviceData();
      await registerSeller({
        first_name: firstName,
        last_name: lastName,
        email: normalizedEmail,
        phone: `${phoneCountry.dial_code}${nationalNumber}`,
        country_code: phoneCountry.code,
        password,
        role: "seller",
        accepted_terms: true,
        ...(referralCode ? { referral_code: referralCode } : {}),
        ...(deviceData ? { device_data: deviceData } : {}),
      });
      const query = new URLSearchParams({
        email: normalizedEmail,
        purpose: "registration",
        country_code: phoneCountry.code,
      });
      toast.success("Verification code sent.");
      router.push(`/confirm-otp?${query.toString()}`);
    } catch (error) {
      const message = getErrorMessage(error);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <Link
          href="/become-a-seller"
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </Link>
        <h1
          id="seller-register-heading"
          className="mt-3 font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl"
        >
          Create your seller account.
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          We&apos;ll send a code to verify your email.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 text-xs font-medium text-muted">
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
          autoCapitalize="none"
          maxLength={254}
          onChange={(event) => {
            event.currentTarget.value = event.currentTarget.value.toLowerCase();
          }}
          required
          placeholder="you@example.com"
        />

        <PhoneInputGroup
          label="Phone number"
          name="phone"
          value={phoneNumber}
          onChange={setPhoneNumber}
          onCountryChange={setPhoneCountry}
          required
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

        <Button type="submit" fullWidth loading={submitting}>
          Create seller account
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}
