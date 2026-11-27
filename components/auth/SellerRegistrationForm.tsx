"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Store,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { InputGroup } from "@/components/common/InputGroup";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import { registerSeller } from "@/services/auth";
import { fetchCountries, type Country } from "@/services/countries";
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
  const [countries, setCountries] = useState<Country[]>([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [countriesError, setCountriesError] = useState<string | null>(null);
  const [countryCode, setCountryCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [countryLoadAttempt, setCountryLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchCountries()
      .then((result) => {
        if (!active) return;
        const activeCountries = result.filter((country) => country.is_active);
        setCountries(activeCountries);
        const localeRegion =
          typeof navigator === "undefined"
            ? ""
            : navigator.language.split("-").pop()?.toUpperCase() ?? "";
        const suggestedCountry =
          activeCountries.find((country) => country.code === localeRegion) ??
          activeCountries.find((country) => country.code === "GB") ??
          activeCountries[0];
        if (suggestedCountry) {
          setCountryCode((currentCode) => currentCode || suggestedCountry.code);
        }
      })
      .catch((error: unknown) => {
        if (active) setCountriesError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setCountriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [countryLoadAttempt]);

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

    const selectedCountry = countries.find(
      (country) => country.code === countryCode,
    );
    if (!selectedCountry) {
      toast.error("Choose your country before creating your account.");
      return;
    }

    const nationalNumber = phoneNumber.replace(/\D/g, "");
    if (nationalNumber.length < 5) {
      toast.error("Enter a valid phone number for the selected country.");
      return;
    }
    const internationalPhone = `${selectedCountry.dial_code}${nationalNumber}`;

    setSubmitting(true);
    try {
      const deviceData = await collectRegistrationDeviceData();
      await registerSeller({
        first_name: firstName,
        last_name: lastName,
        email: normalizedEmail,
        phone: internationalPhone,
        country_code: selectedCountry.code,
        password,
        role: "seller",
        accepted_terms: true,
        ...(referralCode ? { referral_code: referralCode } : {}),
        ...(deviceData ? { device_data: deviceData } : {}),
      });
      const query = new URLSearchParams({
        email: normalizedEmail,
        purpose: "registration",
        country_code: selectedCountry.code,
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
        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
          <Store size={14} aria-hidden="true" />
          Seller registration
        </p>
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

        <InputGroup
          label="Phone number"
          helperText={
            <p className="text-xs text-muted">
              Country from your region. Wallet currency:{" "}
              <span className="font-semibold text-foreground">
                {countries.find((country) => country.code === countryCode)
                  ?.currency_code ?? "-"}
              </span>
              .
            </p>
          }
        >
          <div className="w-36 flex-none border-r border-border">
            <SelectDropdown
              aria-label="Country calling code"
              value={countryCode}
              onChange={(event) => setCountryCode(event.target.value)}
              options={countries.map((country) => ({
                value: country.code,
                label: `${country.flag ? `${country.flag} ` : ""}${country.dial_code} ${country.name}`,
              }))}
              placeholder={
                countriesLoading ? "Loading..." : "Country"
              }
              disabled={countriesLoading || countries.length === 0}
              required
              containerClassName="h-full"
              className="!min-h-12 !rounded-none !border-0 !bg-transparent !pl-3 !pr-8 focus:!border-transparent focus:!ring-0"
            />
          </div>
          <TextInput
            aria-label="National phone number"
            name="phone"
            type="tel"
            autoComplete="tel-national"
            maxLength={15}
            minLength={5}
            required
            inputMode="numeric"
            value={phoneNumber}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "").slice(0, 15);
              setPhoneNumber(
                digits.length >= 5 && digits.startsWith("0")
                  ? digits.slice(1)
                  : digits,
              );
            }}
            placeholder="Phone number"
            containerClassName="min-w-0 flex-1"
            className="!min-h-12 !rounded-none !border-0 !bg-transparent !pr-3.5 focus:!border-transparent focus:!ring-0"
          />
        </InputGroup>
        {countriesError && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-tertiary">
            <span role="alert">{countriesError}</span>
            <Button
              type="button"
              variant="outline"
              className="min-h-9 px-3 text-xs"
              onClick={() => {
                setCountriesLoading(true);
                setCountriesError(null);
                setCountryLoadAttempt((attempt) => attempt + 1);
              }}
            >
              Retry country list
            </Button>
          </div>
        )}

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
          Optional device data helps protect referrals. It is collected only
          with analytics consent.
        </p>

        <Button type="submit" fullWidth loading={submitting}>
          Create seller account
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}
